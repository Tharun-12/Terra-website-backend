
import express from "express";
import {
  AccessToken,
  RoomAgentDispatch,
  RoomConfiguration,
} from "livekit-server-sdk";
import crypto from "crypto";

const router = express.Router();

const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY;
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET;
const LIVEKIT_URL = process.env.LIVEKIT_URL;

const AGENT_NAME =
  process.env.LIVEKIT_AGENT_NAME || "terra-voice-agent";

const AGENT_DEPLOYMENT =
  process.env.LIVEKIT_AGENT_DEPLOYMENT || "dev-75f801ac";

router.post("/token", async (req, res) => {
  try {
    if (!LIVEKIT_API_KEY || !LIVEKIT_API_SECRET || !LIVEKIT_URL) {
      return res.status(500).json({
        success: false,
        message: "LiveKit environment variables are missing.",
      });
    }

    const identity = `visitor-${crypto.randomUUID()}`;
    const roomName = `terra-${crypto.randomUUID()}`;

    const token = new AccessToken(
      LIVEKIT_API_KEY,
      LIVEKIT_API_SECRET,
      {
        identity,
        ttl: "15m",
      }
    );

    token.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    // IMPORTANT: Dispatch to the actual development deployment.
    token.roomConfig = new RoomConfiguration({
      agents: [
        new RoomAgentDispatch({
          agentName: AGENT_NAME,
          deployment: AGENT_DEPLOYMENT,
        }),
      ],
    });

    const jwt = await token.toJwt();

    console.log("[LIVEKIT] Token generated:", {
      identity,
      roomName,
      agentName: AGENT_NAME,
      deployment: AGENT_DEPLOYMENT,
    });

    return res.status(200).json({
      success: true,
      token: jwt,
      url: LIVEKIT_URL,
      serverUrl: LIVEKIT_URL,
      roomName,
      identity,
      participantName: identity,
    });
  } catch (error) {
    console.error("[LIVEKIT] Token error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate LiveKit token.",
    });
  }
});

export default router;
