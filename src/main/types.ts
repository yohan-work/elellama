import type { BrowserWindow } from 'electron';
import type { ChatRequestPayload, EmbedRequestPayload } from '../shared/types.js';

export type RegisterHandlers = (win: BrowserWindow) => void;

export interface ChatArgs extends ChatRequestPayload {}
export interface EmbedArgs extends EmbedRequestPayload {}


