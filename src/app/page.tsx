"use client";

import React from "react";
import { useVoiceMachine } from "@/lib/machine/useVoiceMachine";
import { VoiceStage } from "@/components/VoiceStage";

export default function HomePage() {
  const { state, dispatch } = useVoiceMachine();
  return <VoiceStage state={state} dispatch={dispatch} />;
}
