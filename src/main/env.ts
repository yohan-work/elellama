// Loads OLLAMA_BASE_URL from environment with a safe default
import 'dotenv/config';

export const OLLAMA_BASE_URL: string =
  process.env.OLLAMA_BASE_URL ?? 'http://127.0.0.1:11434';


