import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import TextToSpeech from '@google-cloud/text-to-speech';

export interface AudioResult {
  audioPath: string;
  audioDuration: number;
}

/**
 * Converts the narration script to MP3 using Google Cloud TTS (Neural2-D voice).
 * Strips HOOK/KEY FACTS/CTA labels before sending so they aren't spoken aloud.
 * Saves the audio file to the system temp directory as audio-<jobId>.mp3.
 * Duration is estimated from file size (MP3 ~128kbps ≈ 16 KB/s); the actual
 * duration is measured precisely by ffprobe during video assembly.
 */
export async function generateAudio(script: string, jobId: string): Promise<AudioResult> {
  const apiKey = process.env.GOOGLE_TTS_API_KEY;
  if (!apiKey) throw new Error('GOOGLE_TTS_API_KEY is not set');

  // Strip section labels for cleaner narration
  const narrationText = script
    .replace(/^HOOK:\s*/m, '')
    .replace(/^KEY FACTS:\s*/m, '')
    .replace(/^CTA:\s*/m, '')
    .trim();

  const client = new TextToSpeech.TextToSpeechClient({
    apiKey,
  });

  const [response] = await client.synthesizeSpeech({
    input: { text: narrationText },
    voice: {
      languageCode: 'en-US',
      name: 'en-US-Neural2-D',
    },
    audioConfig: {
      audioEncoding: 'MP3',
      speakingRate: 1.0,
    },
  });

  if (!response.audioContent) throw new Error('No audio content returned from Google TTS');

  const audioPath = path.join(os.tmpdir(), `audio-${jobId}.mp3`);
  fs.writeFileSync(audioPath, response.audioContent as Uint8Array);

  // Estimate duration from file size (MP3 ~128kbps ≈ 16KB/s)
  const stats = fs.statSync(audioPath);
  const audioDuration = Math.max(5, Math.round(stats.size / 16000));

  return { audioPath, audioDuration };
}
