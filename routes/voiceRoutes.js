
import express from "express";
import crypto from "node:crypto";

import {
  AccessToken,
  AgentDispatchClient,
} from "livekit-server-sdk";

const router = express.Router();

const AGENT_NAME = "terra-voice-agent";

router.post("/token", async (req, res) => {
  try {
    const {
      LIVEKIT_URL,
      LIVEKIT_API_KEY,
      LIVEKIT_API_SECRET,
      LIVEKIT_AGENT_DEPLOYMENT,
    } = process.env;

    if (
      !LIVEKIT_URL ||
      !LIVEKIT_API_KEY ||
      !LIVEKIT_API_SECRET
    ) {
      return res.status(500).json({
        success: false,
        message: "LiveKit environment configuration is incomplete.",
      });
    }

    const id = crypto.randomUUID()
      .replace(/-/g, "")
      .slice(0, 16);

    const roomName = `terra-${id}`;
    const identity = `visitor-${id}`;

    // Create visitor token.
    const accessToken = new AccessToken(
      LIVEKIT_API_KEY,
      LIVEKIT_API_SECRET,
      {
        identity,
        ttl: "15m",
      }
    );

    accessToken.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    const jwt = await accessToken.toJwt();

    // Convert WebSocket URL into HTTP URL for dispatch API.
    const livekitHost = LIVEKIT_URL
      .replace(/^wss:/, "https:")
      .replace(/^ws:/, "http:")
      .replace(/\/+$/, "");

    const dispatchClient = new AgentDispatchClient(
      livekitHost,
      LIVEKIT_API_KEY,
      LIVEKIT_API_SECRET
    );

    const dispatchOptions = LIVEKIT_AGENT_DEPLOYMENT
      ? {
          deployment: LIVEKIT_AGENT_DEPLOYMENT,
        }
      : undefined;

    console.log("[VOICE] Creating agent dispatch:", {
      roomName,
      agentName: AGENT_NAME,
    });

    const dispatch = await dispatchClient.createDispatch(
      roomName,
      AGENT_NAME,
      dispatchOptions
    );

    console.log("[VOICE] Agent dispatch successful:", {
      roomName,
      agentName: dispatch.agentName,
      deployment:
        LIVEKIT_AGENT_DEPLOYMENT || "default",
    });

    return res.status(200).json({
      success: true,
      token: jwt,
      url: LIVEKIT_URL,
      serverUrl: LIVEKIT_URL,
      roomName,
      identity,
    });

  } catch (error) {
    console.error("[VOICE TOKEN ERROR]", error);

    return res.status(500).json({
      success: false,
      message:
        error.message || "Unable to start voice session.",
    });
  }
});

export default router;
