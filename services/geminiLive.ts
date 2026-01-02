import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration, Tool } from '@google/genai';
import { SYSTEM_INSTRUCTION } from '../constants';

// Audio Context Helpers
const createAudioContext = (sampleRate: number) => 
  new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate });

function base64ToFloat32Array(base64: string): Float32Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768.0;
  }
  return float32;
}

function float32ToB64PCM(data: Float32Array): string {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = Math.max(-1, Math.min(1, data[i])) * 32768;
  }
  let binary = '';
  const bytes = new Uint8Array(int16.buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Tool Definitions
const createMissionTool: FunctionDeclaration = {
  name: 'create_mission',
  description: 'Cria uma nova missão para o jogador quando ele solicita ou quando a IA sugere uma tarefa.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: 'O título da missão.' },
      type: { type: Type.STRING, enum: ['PRIMARY', 'SECONDARY', 'PASSIVE', 'DEBUFF'], description: 'O tipo da missão (Ouro/Primaria, Prata/Secundaria, Habito/Passiva, Penalidade/Debuff).' },
      attribute: { type: Type.STRING, enum: ['FOR', 'INT', 'DIS', 'CAR', 'RES'], description: 'O atributo relacionado (FOR, INT, DIS, CAR, RES).' }
    },
    required: ['title', 'type', 'attribute']
  }
};

const updateStatusTool: FunctionDeclaration = {
  name: 'update_player_status',
  description: 'Concede recompensas (XP, HP) ou aplica penalidades baseadas na conversa.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      xpAmount: { type: Type.NUMBER, description: 'Quantidade de XP a adicionar (pode ser negativo).' },
      hpAmount: { type: Type.NUMBER, description: 'Quantidade de HP a adicionar/curar (pode ser negativo para dano).' },
      reason: { type: Type.STRING, description: 'Motivo da alteração para o log.' }
    },
    required: ['xpAmount', 'hpAmount', 'reason']
  }
};

const tools: Tool[] = [
  { functionDeclarations: [createMissionTool, updateStatusTool] },
  { googleSearch: {} }
];

export class VoiceSystem {
  private ai: GoogleGenAI;
  private session: any = null;
  private inputContext: AudioContext | null = null;
  private outputContext: AudioContext | null = null;
  private inputSource: MediaStreamAudioSourceNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private nextStartTime = 0;
  public isConnected = false;
  
  // Callbacks
  public onStatusChange: (status: string) => void = () => {};
  public onAudioData: (visualizerData: number) => void = () => {};
  public onToolCall: (name: string, args: any) => Promise<any> = async () => ({ result: 'ok' });

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  async connect(playerContextStr: string) {
    if (this.isConnected) return;

    try {
      this.onStatusChange('Iniciando Conexão...');
      
      this.inputContext = createAudioContext(16000);
      this.outputContext = createAudioContext(24000);

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const sessionPromise = this.ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          tools: tools,
          responseModalities: [Modality.AUDIO],
          systemInstruction: SYSTEM_INSTRUCTION + `\n\nCONTEXTO DO JOGADOR:\n${playerContextStr}\n\nVocê tem acesso à internet via Google Search para buscar informações atuais, tutoriais ou fatos para ajudar o jogador.`,
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
        },
        callbacks: {
          onopen: () => {
            this.isConnected = true;
            this.onStatusChange('SISTEMA ONLINE');
            this.startAudioInput(stream, sessionPromise);
          },
          onmessage: async (msg: LiveServerMessage) => {
            this.handleMessage(msg);
          },
          onclose: () => {
            this.isConnected = false;
            this.onStatusChange('SISTEMA OFFLINE');
          },
          onerror: (e) => {
            console.error(e);
            this.isConnected = false;
            this.onStatusChange('ERRO NO SISTEMA');
          }
        }
      });
      
      this.session = sessionPromise;

    } catch (err) {
      console.error('Connection failed', err);
      this.onStatusChange('FALHA DE CONEXÃO');
    }
  }

  private startAudioInput(stream: MediaStream, sessionPromise: Promise<any>) {
    if (!this.inputContext) return;

    this.inputSource = this.inputContext.createMediaStreamSource(stream);
    this.processor = this.inputContext.createScriptProcessor(4096, 1, 1);

    this.processor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      
      let sum = 0;
      for (let i = 0; i < inputData.length; i++) sum += inputData[i] * inputData[i];
      this.onAudioData(Math.sqrt(sum / inputData.length));

      const b64Data = float32ToB64PCM(inputData);
      
      sessionPromise.then(session => {
        session.sendRealtimeInput({
          media: {
            mimeType: 'audio/pcm;rate=16000',
            data: b64Data
          }
        });
      });
    };

    this.inputSource.connect(this.processor);
    this.processor.connect(this.inputContext.destination);
  }

  private async handleMessage(message: LiveServerMessage) {
    // Handle Tool Calls
    if (message.toolCall) {
        for (const fc of message.toolCall.functionCalls) {
            console.log('Tool Call:', fc.name, fc.args);
            let result = { result: 'ok' };
            try {
                result = await this.onToolCall(fc.name, fc.args);
            } catch (e) {
                console.error('Tool exec error', e);
                result = { error: 'Failed to execute' } as any;
            }
            
            this.session.then((session: any) => {
                session.sendToolResponse({
                    functionResponses: {
                        id: fc.id,
                        name: fc.name,
                        response: result
                    }
                });
            });
        }
    }

    // Handle Audio Output
    if (!this.outputContext) return;
    const serverContent = message.serverContent;

    if (serverContent?.modelTurn?.parts?.[0]?.inlineData?.data) {
      const b64 = serverContent.modelTurn.parts[0].inlineData.data;
      const pcmData = base64ToFloat32Array(b64);
      
      let sum = 0;
      for (let i = 0; i < pcmData.length; i++) sum += pcmData[i] * pcmData[i];
      this.onAudioData(Math.sqrt(sum / pcmData.length));

      const audioBuffer = this.outputContext.createBuffer(1, pcmData.length, 24000);
      audioBuffer.getChannelData(0).set(pcmData);

      const source = this.outputContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.outputContext.destination);

      this.nextStartTime = Math.max(this.outputContext.currentTime, this.nextStartTime);
      source.start(this.nextStartTime);
      this.nextStartTime += audioBuffer.duration;
    }

    if (serverContent?.interrupted) {
      this.nextStartTime = 0;
    }
  }

  async disconnect() {
    this.inputSource?.disconnect();
    this.processor?.disconnect();
    this.inputContext?.close();
    this.outputContext?.close();
    this.inputSource?.mediaStream.getTracks().forEach(t => t.stop());
    this.isConnected = false;
    this.onStatusChange('SISTEMA DESCONECTADO');
  }
}