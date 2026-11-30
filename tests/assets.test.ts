import { describe, it, expect, vi, afterEach } from "vitest";
import * as THREE from "three";
import { MeshBVH, acceleratedRaycast } from "three-mesh-bvh";
import { clampVisualSpec, Scene3DObjectSchema, VisualPatchSchema } from "@/lib/lessons/schema";
import { POST as resolveAsset } from "@/app/api/assets/resolve/route";
import { GET as fetchAssetFile } from "@/app/api/assets/file/route";
import { GET as fetchDraco } from "@/app/api/assets/draco/[file]/route";

describe("assetQuery schema & clamping", () => {
  it("accepts clean 1-3 word object queries and strips URL/code junk", () => {
    const valid = Scene3DObjectSchema.safeParse({
      id: "dino",
      shape: "box",
      position: [0, 0, 0],
      color: "#fbbf24",
      assetQuery: "triceratops skull",
    });
    expect(valid.success).toBe(true);

    const clamped = clampVisualSpec({
      type: "scene3d",
      objects: [
        {
          id: "safe",
          shape: "sphere",
          position: [0, 0, 0],
          color: "#38bdf8",
          assetQuery: "pilot whale skull",
        },
        {
          id: "bad-url",
          shape: "sphere",
          position: [1, 0, 0],
          color: "#38bdf8",
          assetQuery: "https://evil.com/hack.glb",
          assetUrl: "https://evil.com/hack.glb",
        },
        {
          id: "ok-url",
          shape: "sphere",
          position: [2, 0, 0],
          color: "#38bdf8",
          assetUrl:
            "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Duck/glTF-Binary/Duck.glb",
        },
      ],
    });
    expect(clamped.type).toBe("scene3d");
    if (clamped.type === "scene3d") {
      expect(clamped.objects[0]?.assetQuery).toBe("pilot whale skull");
      expect(clamped.objects[1]?.assetQuery).toBeUndefined();
      expect(clamped.objects[1]?.assetUrl).toBeUndefined();
      expect(clamped.objects[2]?.assetUrl).toContain("KhronosGroup/glTF-Sample-Assets");
    }

    expect(
      VisualPatchSchema.safeParse({ focusIds: ["a"], hiddenIds: ["part-1"], dimOthers: true })
        .success
    ).toBe(true);
  });
});

describe("/api/assets/resolve & /api/assets/file", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.SMITHSONIAN_API_KEY;
  });

  it("picks CC0 GLB under 5MB across multi-source lookup and blocks oversized/ZIP/NC assets", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.startsWith("https://api.si.edu/")) {
        return new Response(
          JSON.stringify({
            response: {
              rows: [
                {
                  title: "Triceratops horridus",
                  content: {
                    descriptiveNonRepeating: {
                      title: { content: "Triceratops horridus" },
                      data_source: "NMNH - Paleobiology",
                      record_ID: "nmnh-1",
                      online_media: {
                        media: [
                          {
                            usage: { access: "CC0" },
                            content: "https://3d-api.si.edu/voyager/3d_package:abc",
                            resources: [
                              {
                                url: "https://3d-api.si.edu/content/document/3d_package:abc/resources/triceratops-huge.glb",
                                filename: "triceratops-huge.glb",
                                attributes: [{ FILE_SIZE: 22_000_000 }],
                              },
                              {
                                url: "https://3d-api.si.edu/content/document/3d_package:abc/resources/triceratops-100k_std_draco.glb",
                                filename: "triceratops-100k_std_draco.glb",
                                attributes: [{ FILE_SIZE: 2_400_000, DRACO_COMPRESSED: true }],
                              },
                            ],
                          },
                        ],
                      },
                    },
                  },
                },
              ],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    const res = await resolveAsset(
      new Request("http://localhost/api/assets/resolve", {
        method: "POST",
        body: JSON.stringify({ objectName: "triceratops" }),
      })
    );
    expect(fetchMock).toHaveBeenCalledTimes(5);
    const json = await res.json();
    expect(json.found).toBe(true);
    expect(json.title).toBe("Triceratops horridus");
    expect(json.author).toBe("NMNH - Paleobiology");
    expect(json.license).toBe("CC0");
    expect(json.provider).toBe("Smithsonian Open Access");
    expect(json.assetUrl).toContain("/api/assets/file?url=");
    expect(decodeURIComponent(json.assetUrl)).toContain("triceratops-100k_std_draco.glb");
  });

  it("resolves Working of human heart from Human Reference Atlas without AI", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (init?.method === "HEAD") {
        return new Response(null, { status: 200, headers: { "Content-Length": "1745560" } });
      }
      if (url.startsWith("https://apps.humanatlas.io/")) {
        return new Response(
          JSON.stringify([
            {
              "@id": "https://purl.humanatlas.io/ref-organ/heart-female/v1.3#primary",
              label: "heart",
              sex: "Female",
              object: {
                file_format: "model/gltf-binary",
                file_subpath: "VH_F_heart",
                file: "https://cdn.humanatlas.io/digital-objects/ref-organ/heart-female/v1.3/assets/3d-vh-f-heart.glb",
              },
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify([]), { status: 200 });
    });

    const res = await resolveAsset(
      new Request("http://localhost/api/assets/resolve", {
        method: "POST",
        body: JSON.stringify({ objectName: "Working of human heart" }),
      })
    );
    const json = await res.json();
    expect(json.found).toBe(true);
    expect(json.provider).toBe("Human Reference Atlas");
    expect(json.license).toBe("CC-BY-4.0");
    expect(decodeURIComponent(json.assetUrl)).toContain("3d-vh-f-heart.glb");
  });

  it("returns found:false cleanly when all external providers fail or error", async () => {
    process.env.SMITHSONIAN_API_KEY = "invalid-key";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Forbidden", { status: 403 })
    );
    const res = await resolveAsset(
      new Request("http://localhost/api/assets/resolve", {
        method: "POST",
        body: JSON.stringify({ objectName: "triceratops" }),
      })
    );
    expect(await res.json()).toEqual({ found: false });
  });

  it("enforces SSRF allowlist for all verified 3D hosts and 5MB cap in /api/assets/file", async () => {
    const evil = await fetchAssetFile(
      new Request("http://localhost/api/assets/file?url=https://evil.com/model.glb")
    );
    expect(evil.status).toBe(400);

    const otherRepo = await fetchAssetFile(
      new Request(
        "http://localhost/api/assets/file?url=" +
          encodeURIComponent("https://raw.githubusercontent.com/random/repo/main/model.glb")
      )
    );
    expect(otherRepo.status).toBe(400);

    const httpUrl = await fetchAssetFile(
      new Request(
        "http://localhost/api/assets/file?url=http://3d-api.si.edu/content/document/a/b.glb"
      )
    );
    expect(httpUrl.status).toBe(400);

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(new Uint8Array(10), {
        status: 200,
        headers: { "Content-Length": String(18 * 1024 * 1024) },
      })
    );
    const big = await fetchAssetFile(
      new Request(
        "http://localhost/api/assets/file?url=" +
          encodeURIComponent("https://cdn.humanatlas.io/digital-objects/ref-organ/heart-female/v1.3/assets/3d-vh-f-heart.glb")
      )
    );
    expect(big.status).toBe(413);
  });

  it("serves allowlisted Three.js draco decoder files and rejects traversal", async () => {
    const ok = await fetchDraco(
      new Request("http://localhost/api/assets/draco/draco_wasm_wrapper.js"),
      { params: Promise.resolve({ file: "draco_wasm_wrapper.js" }) }
    );
    expect(ok.status).toBe(200);

    const bad = await fetchDraco(
      new Request("http://localhost/api/assets/draco/secret.txt"),
      { params: Promise.resolve({ file: "secret.txt" }) }
    );
    expect(bad.status).toBe(404);
  });

  it("supports MeshBVH accelerated raycast on Three.js 0.187 BufferGeometry", () => {
    const geo = new THREE.SphereGeometry(1, 64, 64);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
    mesh.updateMatrixWorld(true);

    const raycaster = new THREE.Raycaster(
      new THREE.Vector3(0, 0, 5),
      new THREE.Vector3(0, 0, -1)
    );
    raycaster.firstHitOnly = true;

    geo.boundsTree = new MeshBVH(geo);
    mesh.raycast = acceleratedRaycast;
    const hits = raycaster.intersectObject(mesh, false);
    expect(hits.length).toBe(1);
    expect(hits[0]!.point.z).toBeCloseTo(1, 2);

    geo.boundsTree = undefined;
    geo.dispose();
    (mesh.material as THREE.Material).dispose();
  });
});

