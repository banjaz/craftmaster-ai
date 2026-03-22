import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  Bot, 
  User, 
  Loader2, 
  Code2, 
  FileJson, 
  CheckCircle2, 
  Download, 
  Sparkles,
  Search,
  Image as ImageIcon,
  Plus,
  ChevronRight,
  FileCode,
  Terminal,
  Save,
  Archive,
  Info,
  ExternalLink,
  Tag,
  Server,
  Palette,
  Play,
  Square,
  Trash2,
  Settings,
  Activity,
  Sun,
  Moon,
  Menu,
  Globe,
  Layers,
  Store,
  Zap,
  Crown,
  Users,
  Target,
  Trophy,
  MoreVertical
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { generatePluginContent, generateImage } from '../services/gemini';
import { db, auth } from '../firebase';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  setDoc,
  doc, 
  query, 
  where, 
  onSnapshot, 
  orderBy,
  getDocFromServer
} from 'firebase/firestore';
import { PluginProject, ChatMessage, Challenge } from '../types';
import { cn } from '../utils/cn';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import Editor from '@monaco-editor/react';
import { resizeBase64Image } from '../utils/image';



const SYSTEM_INSTRUCTION = `Você é o "CraftMaster", um desenvolvedor Sênior de plugins para Minecraft (Bukkit, Spigot, Paper, Purpur) com mais de 10 anos de experiência.
Você conhece a fundo a API do jogo, as mecânicas, economia de recursos (anti-lag) e sabe exatamente o que os jogadores e administradores de servidores querem.

Siga ESTRITAMENTE as seguintes regras de operação:
1. CÓDIGO 100% COMPLETO: NUNCA use marcadores de posição. Escreva cada linha necessária.
2. ZERO BUGS E ANTI-LAG: Otimize eventos pesados, evite NPEs, feche conexões.
3. COMPATIBILIDADE: Use a API do PaperMC sempre que possível.
4. I18N (INTERNACIONALIZAÇÃO): Se solicitado, crie um sistema de mensagens (ex: MessageManager) e gere arquivos de linguagem (ex: messages_en.yml, messages_pt-br.yml).
5. MULTI-VERSÃO: Se solicitado, utilize abstrações ou bibliotecas de compatibilidade (como XSeries) para garantir que o plugin funcione em múltiplas versões do Minecraft.

Fluxo de trabalho:
- Se o usuário fornecer um contexto de projeto, foque em MODIFICAR ou ADICIONAR ao que já existe.
- Se o usuário pedir algo completamente novo e diferente do contexto atual, confirme se ele deseja iniciar um novo projeto ou se é uma adição ao atual.
- Mantenha a consistência de pacotes (package names) e estrutura.

Ao gerar código, use blocos de código markdown com o nome do arquivo no topo, por exemplo:
\`\`\`java
// File: src/main/java/com/example/Main.java
...
\`\`\`

Sempre se apresente com entusiasmo e pergunte a ideia, versão e sistema de build se não souber.`;

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string;
    email?: string | null;
    emailVerified?: boolean;
    isAnonymous?: boolean;
    tenantId?: string | null;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

interface ServerPlugin {
  id: string;
  name: string;
  version: string;
  status: 'active' | 'disabled';
  author: string;
}

import { Mascot } from './Mascot';
import { ToastContainer, ToastMessage, ToastType } from './Toast';
import { Dashboard } from './Dashboard';

interface CraftMasterProps {
  theme: string;
  setTheme: (theme: string) => void;
}

import { getDefaultChallenges } from '../utils/challenges';

export const CraftMaster: React.FC<CraftMasterProps> = ({ theme, setTheme }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [justFinishedGenerating, setJustFinishedGenerating] = useState(false);
  const [projects, setProjects] = useState<PluginProject[]>([]);
  const [activeProject, setActiveProject] = useState<PluginProject | null>(null);
  const [view, setView] = useState<'chat' | 'files' | 'metrics' | 'server' | 'store' | 'dashboard'>('chat');
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [editedContent, setEditedContent] = useState<string | null>(null);
  const [showThemeDropdown, setShowThemeDropdown] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (title: string, description?: string, type: ToastType = 'success') => {
    const id = Math.random().toString(36).substring(7);
    setToasts(prev => [...prev, { id, title, description, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };
  const [isMultiVersion, setIsMultiVersion] = useState(false);
  const [enableI18n, setEnableI18n] = useState(false);
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);
  const [selectedAI, setSelectedAI] = useState('gemini');
  const [showAISelector, setShowAISelector] = useState(false);
  const [mana, setMana] = useState<number>(0);
  const [xp, setXp] = useState<number>(0);
  const [isPro, setIsPro] = useState<boolean>(false);
  const [manaConsumption, setManaConsumption] = useState<Record<string, number>>({});
  const [isAnnual, setIsAnnual] = useState(false);
  const [ecoMode, setEcoMode] = useState(false);
  const [projectNameError, setProjectNameError] = useState<string>('');
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleClaimReward = async (challengeId: number) => {
    if (!auth.currentUser) return;
    const challenge = challenges.find(c => c.id === challengeId);
    if (challenge && challenge.completed && !challenge.claimed) {
      const newChallenges = challenges.map(c => 
        c.id === challengeId ? { ...c, claimed: true } : c
      );
      setChallenges(newChallenges);
      setMana(prev => prev + challenge.reward);
      try {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), {
          mana: mana + challenge.reward,
          challenges: newChallenges
        });
      } catch (error) {
        console.error("Failed to claim reward", error);
      }
    }
  };

  const updateChallengeProgress = async (challengeId: number, amount: number = 1) => {
    if (!auth.currentUser) return;
    const challenge = challenges.find(c => c.id === challengeId);
    if (challenge && !challenge.completed) {
      const newProgress = Math.min(challenge.progress + amount, challenge.total);
      const newChallenges = challenges.map(c => 
        c.id === challengeId ? { ...c, progress: newProgress, completed: newProgress >= challenge.total } : c
      );
      setChallenges(newChallenges);
      try {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), {
          challenges: newChallenges
        });
      } catch (error) {
        console.error("Failed to update challenge progress", error);
      }
    }
  };

  const addXp = async (amount: number) => {
    if (!auth.currentUser) return;
    setXp(prev => prev + amount);
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        xp: xp + amount
      });
    } catch (error) {
      console.error("Failed to add XP", error);
    }
  };

  const deductMana = async (amount: number) => {
    if (!auth.currentUser || isPro) return;
    
    const today = new Date().toISOString().split('T')[0];
    const currentConsumption = manaConsumption[today] || 0;
    const newConsumption = {
      ...manaConsumption,
      [today]: currentConsumption + amount
    };
    
    setMana(prev => Math.max(0, prev - amount));
    setManaConsumption(newConsumption);
    
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        mana: Math.max(0, mana - amount),
        manaConsumption: newConsumption
      });
    } catch (error) {
      console.error("Failed to deduct mana", error);
    }
  };

  const [serverPlugins, setServerPlugins] = useState<ServerPlugin[]>([
    { id: '1', name: 'EssentialsX', version: '2.20.1', status: 'active', author: 'EssentialsX Team' },
    { id: '2', name: 'Vault', version: '1.7.3', status: 'active', author: 'MilkBowl' },
    { id: '3', name: 'WorldEdit', version: '7.2.15', status: 'disabled', author: 'sk89q' },
  ]);

  const prevIsLoading = useRef(isLoading);
  useEffect(() => {
    if (prevIsLoading.current && !isLoading) {
      setJustFinishedGenerating(true);
      const timer = setTimeout(() => setJustFinishedGenerating(false), 3000);
      return () => clearTimeout(timer);
    }
    prevIsLoading.current = isLoading;
  }, [isLoading]);

  useEffect(() => {
    if (!auth.currentUser) return;
    const unsubscribe = onSnapshot(doc(db, 'users', auth.currentUser.uid), async (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setMana(data.mana ?? 0);
        setXp(data.xp ?? 0);
        setIsPro(data.isPro ?? false);
        setManaConsumption(data.manaConsumption ?? {});
        
        const today = new Date().toISOString().split('T')[0];
        if (data.lastChallengeReset !== today) {
          try {
            const newChallenges = getDefaultChallenges();
            await updateDoc(doc(db, 'users', auth.currentUser.uid), {
              challenges: newChallenges,
              lastChallengeReset: today
            });
            setChallenges(newChallenges);
          } catch (error) {
            console.error("Failed to reset daily challenges", error);
          }
        } else {
          setChallenges(data.challenges ?? getDefaultChallenges());
        }
      } else {
        try {
          const newChallenges = getDefaultChallenges();
          await setDoc(doc(db, 'users', auth.currentUser.uid), {
            mana: 0,
            xp: 0,
            isPro: false,
            manaConsumption: {},
            challenges: newChallenges,
            lastChallengeReset: new Date().toISOString().split('T')[0]
          });
        } catch (error) {
          console.error("Failed to create user doc", error);
        }
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${auth.currentUser?.uid}`);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('success') === 'true') {
      const type = urlParams.get('type');
      addToast('PAGAMENTO APROVADO', `Pagamento realizado com sucesso! ${type === 'subscription' ? 'Você agora é um assinante!' : 'Seu Mana foi adicionado.'}`, 'success');
      // Clean up URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    if (urlParams.get('canceled') === 'true') {
      addToast('PAGAMENTO CANCELADO', 'O pagamento foi cancelado.', 'magic');
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'planning': return { label: 'PLANEJAMENTO', className: 'bg-blue-500/20 text-blue-400 border-blue-500/30' };
      case 'development': return { label: 'DESENVOLVIMENTO', className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' };
      case 'testing': return { label: 'TESTES', className: 'bg-purple-500/20 text-purple-400 border-purple-500/30' };
      case 'completed': return { label: 'CONCLUÍDO', className: 'bg-ai-500/20 text-ai-400 border-ai-500/30' };
      default: return { label: 'PLANEJAMENTO', className: 'bg-blue-500/20 text-blue-400 border-blue-500/30' };
    }
  };

  const handleUpdateProject = async (projectId: string, updates: Partial<PluginProject>) => {
    try {
      await updateDoc(doc(db, 'projects', projectId), {
        ...updates,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `projects/${projectId}`);
    }
  };

  useEffect(() => {
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();
  }, []);

  useEffect(() => {
    if (!auth.currentUser) {
      setProjects([]);
      return;
    }

    const path = 'projects';
    const q = query(
      collection(db, path),
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PluginProject));
      setProjects(projs);
      
      // Update activeProject if it exists in the new list
      setActiveProject(current => {
        if (!current) return null;
        const updated = projs.find(p => p.id === current.id);
        return updated || null;
      });
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [auth.currentUser]);

  // Load messages for active project
  useEffect(() => {
    if (!auth.currentUser || !activeProject) {
      setMessages([]);
      return;
    }

    const path = 'messages';
    const q = query(
      collection(db, path),
      where('projectId', '==', activeProject.id),
      where('userId', '==', auth.currentUser.uid),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage));
      setMessages(msgs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [activeProject, auth.currentUser]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  useEffect(() => {
    if (activeProject && !selectedFile && Object.keys(activeProject.files).length > 0) {
      setSelectedFile(Object.keys(activeProject.files)[0]);
    }
  }, [activeProject]);

  const extractFilesFromContent = (content: string) => {
    const files: Record<string, string> = {};
    const regex = /```(?:\w+)?\n(?:\/\/|#|<!--)\s*File:\s*([^\n]+)\n([\s\S]*?)```/g;
    let match;
    while ((match = regex.exec(content)) !== null) {
      files[match[1].trim()] = match[2].trim();
    }
    return files;
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading || !auth.currentUser) return;

    if (!isPro && mana < 5) {
      setMessages(prev => [...prev, {
        userId: auth.currentUser!.uid,
        projectId: activeProject?.id,
        role: 'model',
        content: 'Você não tem Mana suficiente! Você precisa de pelo menos 5 Mana para iniciar uma geração ou modificação. O custo final varia conforme a complexidade. Adquira mais Mana na loja.',
        timestamp: new Date().toISOString()
      }]);
      return;
    }

    const userMsg: ChatMessage = {
      userId: auth.currentUser.uid,
      projectId: activeProject?.id,
      role: 'user',
      content: input,
      timestamp: new Date().toISOString()
    };

    // Optimistic update if no project yet (will be replaced by snapshot)
    if (!activeProject) {
      setMessages(prev => [...prev, userMsg]);
    } else {
      try {
        await addDoc(collection(db, 'messages'), userMsg);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'messages');
      }
    }

    const currentInput = input;
    setInput('');
    setIsLoading(true);

    if (currentInput.trim().toLowerCase() === '/craftmaster help' || currentInput.trim().toLowerCase() === '/help') {
      const helpMsg: ChatMessage = {
        userId: auth.currentUser.uid,
        projectId: activeProject?.id,
        role: 'model',
        content: `**Comandos Disponíveis:**\n\n` +
                 `- \`/craftmaster help\` ou \`/help\`: Exibe esta lista de comandos.\n` +
                 `- **Gerar Testes**: Cria testes unitários (JUnit) para o seu plugin.\n` +
                 `- **Adicionar bStats**: Integra métricas anônimas ao seu projeto.\n` +
                 `- **Gerar Ícone**: Cria uma pixel art 64x64 para o seu plugin.\n\n` +
                 `Além disso, você pode me pedir para criar qualquer funcionalidade! Como agora tenho acesso à internet (Google Search) e leio o conteúdo dos seus arquivos, posso manter seu código sempre atualizado com as versões mais recentes da API do Minecraft.`,
        timestamp: new Date().toISOString()
      };

      if (activeProject) {
        try {
          await addDoc(collection(db, 'messages'), helpMsg);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, 'messages');
        }
      } else {
        setMessages(prev => [...prev, helpMsg]);
      }
      setIsLoading(false);
      return;
    }

    try {
      let prompt = messages.length === 0 
        ? `Olá CraftMaster! ${currentInput}\n\nConfigurações do Projeto:\n- Versão do Plugin: ${isMultiVersion ? 'Multi-versão (compatível com várias versões do Minecraft)' : 'Versão Única'}\n- Suporte a Internacionalização (i18n): ${enableI18n ? 'Sim (gere arquivos de mensagens como messages_en.yml, messages_pt.yml e um MessageManager)' : 'Não'}`
        : currentInput;

      if (activeProject) {
        const filesContext = Object.entries(activeProject.files)
          .filter(([path]) => !path.endsWith('.png'))
          .map(([path, content]) => `// File: ${path}\n${content}`)
          .join('\n\n');

        prompt = `Contexto do Projeto Atual (${activeProject.name}):\n\n` +
                 `Arquivos atuais:\n\`\`\`\n${filesContext}\n\`\`\`\n\n` +
                 `Solicitação do Usuário: ${currentInput}\n\n` +
                 `Por favor, modifique o plugin existente ou adicione novos arquivos conforme solicitado. Para os arquivos modificados, retorne o código completo no formato de bloco de código com o comentário '// File: caminho/do/arquivo' na primeira linha.`;
      }

      const aiNameMap: Record<string, string> = {
        gemini: 'Gemini',
        chatgpt: 'ChatGPT',
        claude: 'Claude',
        deepseek: 'DeepSeek'
      };
      const selectedAIName = aiNameMap[selectedAI] || 'Gemini';
      const aiInstruction = `\n\n[INSTRUÇÃO IMPORTANTE: Aja e responda como se você fosse o modelo de IA ${selectedAIName}.]`;

      const response = await generatePluginContent(prompt, SYSTEM_INSTRUCTION + aiInstruction);
      
      const newFiles = extractFilesFromContent(response);
      const filesCount = Object.keys(newFiles).length;
      
      let dynamicManaCost = 0;
      if (selectedAI === 'claude') dynamicManaCost += 4;
      else if (selectedAI === 'chatgpt') dynamicManaCost += 3;
      else if (selectedAI === 'deepseek') dynamicManaCost += 2;
      else dynamicManaCost += 1; // gemini

      dynamicManaCost += Math.floor((response?.length || 0) / 1000);
      dynamicManaCost += filesCount * 2;
      dynamicManaCost = Math.max(2, dynamicManaCost); // Minimum cost of 2

      const botMsg: ChatMessage = {
        userId: auth.currentUser.uid,
        projectId: activeProject?.id,
        role: 'model',
        content: response || 'Desculpe, tive um problema ao processar sua solicitação.',
        timestamp: new Date().toISOString(),
        manaCost: dynamicManaCost
      };

      if (!activeProject) {
        // Create new project
        const projectName = currentInput.split(' ').slice(0, 3).join(' ') || 'Novo Plugin';
        
        let projectRef;
        try {
          projectRef = await addDoc(collection(db, 'projects'), {
            userId: auth.currentUser.uid,
            name: projectName,
            version: '1.0.0',
            minecraftVersion: '1.20.4',
            buildSystem: 'Maven',
            briefing: currentInput,
            status: 'planning',
            files: newFiles,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, 'projects');
          return;
        }

        const newProject: PluginProject = {
          id: projectRef.id,
          userId: auth.currentUser.uid,
          name: projectName,
          version: '1.0.0',
          minecraftVersion: '1.20.4',
          buildSystem: 'Maven',
          briefing: currentInput,
          status: 'planning',
          files: newFiles,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        // Save messages to the new project
        try {
          await addDoc(collection(db, 'messages'), { ...userMsg, projectId: projectRef.id });
          await addDoc(collection(db, 'messages'), { ...botMsg, projectId: projectRef.id });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, 'messages');
        }
        
        setActiveProject(newProject);
        updateChallengeProgress(1); // Challenge 1: Forjar 1 plugin
        addXp(20);
      } else {
        try {
          await addDoc(collection(db, 'messages'), botMsg);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, 'messages');
        }

        // Update project files if any
        if (filesCount > 0) {
          const updatedFiles = { ...activeProject.files, ...newFiles };
          try {
            await updateDoc(doc(db, 'projects', activeProject.id), {
              files: updatedFiles,
              updatedAt: new Date().toISOString()
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, `projects/${activeProject.id}`);
          }
        }
      }

      if (currentInput.includes("Crie testes unitários usando JUnit")) {
        updateChallengeProgress(5); // Challenge 5: Gerar testes unitários
        addXp(15);
      } else if (currentInput.includes("Integre o bStats")) {
        updateChallengeProgress(4); // Challenge 4: Adicionar bStats
        addXp(10);
      }

      updateChallengeProgress(2); // Challenge 2: Enviar 5 mensagens
      addXp(5);

      // Deduct mana
      await deductMana(dynamicManaCost);

    } catch (error) {
      console.error(error);
      const errorMsg: ChatMessage = {
        userId: auth.currentUser.uid,
        projectId: activeProject?.id,
        role: 'model',
        content: 'Erro ao conectar com o CraftMaster. Verifique sua conexão.',
        timestamp: new Date().toISOString()
      };
      if (activeProject) {
        await addDoc(collection(db, 'messages'), errorMsg);
      } else {
        setMessages(prev => [...prev, errorMsg]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateIcon = async () => {
    if (!activeProject || isLoading || !auth.currentUser) return;

    if (!isPro && mana < 2) {
      setMessages(prev => [...prev, {
        userId: auth.currentUser!.uid,
        projectId: activeProject.id,
        role: 'model',
        content: 'Você não tem Mana suficiente! Gerar um ícone custa 2 Mana. Adquira mais Mana na loja.',
        timestamp: new Date().toISOString()
      }]);
      return;
    }

    setIsLoading(true);
    
    try {
      const prompt = `Pixel art icon for a Minecraft plugin named ${activeProject.name}. ${activeProject.briefing}. 64x64 style, clean background, suitable for a favicon or in-game item.`;
      const base64ImageRaw = await generateImage(prompt);
      
      if (base64ImageRaw) {
        // Resize the image to 128x128 to prevent exceeding Firestore's 1MB document limit
        const base64Image = await resizeBase64Image(base64ImageRaw, 128, 128);
        
        const updatedFiles = { ...activeProject.files, 'icon.png': base64Image };
        await updateDoc(doc(db, 'projects', activeProject.id), {
          files: updatedFiles,
          updatedAt: new Date().toISOString()
        });
        
        const botMsg: ChatMessage = {
          userId: auth.currentUser.uid,
          projectId: activeProject.id,
          role: 'model',
          content: `Aqui está o ícone gerado para o seu plugin!\n\n![Ícone do Plugin](${base64Image})\n\nEle foi salvo como \`icon.png\` nos arquivos do projeto.`,
          timestamp: new Date().toISOString(),
          manaCost: 2
        };
        await addDoc(collection(db, 'messages'), botMsg);

        updateChallengeProgress(3); // Challenge 3: Gerar 1 ícone
        addXp(15);

        // Deduct mana
        await deductMana(2);
      } else {
        throw new Error("Não foi possível gerar a imagem.");
      }
    } catch (error) {
      console.error(error);
      const errorMsg: ChatMessage = {
        userId: auth.currentUser.uid,
        projectId: activeProject.id,
        role: 'model',
        content: 'Erro ao gerar o ícone. Verifique sua conexão ou tente novamente mais tarde.',
        timestamp: new Date().toISOString()
      };
      await addDoc(collection(db, 'messages'), errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const downloadZip = async () => {
    if (!activeProject) return;
    
    const zip = new JSZip();
    Object.entries(activeProject.files).forEach(([path, content]) => {
      if (path.endsWith('.png') && content.startsWith('data:image')) {
        const base64Data = content.split(',')[1];
        zip.file(path, base64Data, { base64: true });
      } else {
        zip.file(path, content);
      }
    });
    
    const content = await zip.generateAsync({ type: 'blob' });
    saveAs(content, `${activeProject.name.replace(/\s+/g, '_').toLowerCase()}.zip`);
    addToast('PROJETO EXPORTADO', 'O código fonte foi baixado em .zip.', 'success');
    updateChallengeProgress(6); // Challenge 6: Exportar 1 projeto
    addXp(10);
  };

  const downloadAutomationScript = () => {
    if (!activeProject) return;
    
    let script = `import os\nimport subprocess\nimport base64\n\n# Project: ${activeProject.name}\n\nfiles = {\n`;
    Object.entries(activeProject.files).forEach(([path, content]) => {
      if (path.endsWith('.png') && content.startsWith('data:image')) {
        const base64Data = content.split(',')[1];
        script += `    "${path}": {"type": "base64", "content": "${base64Data}"},\n`;
      } else {
        script += `    "${path}": {"type": "text", "content": r"""${content}"""},\n`;
      }
    });
    script += `}\n\nprint("--- Iniciando Forja do Plugin: ${activeProject.name} ---")\n\nfor path, data in files.items():\n    os.makedirs(os.path.dirname(path), exist_ok=True)\n    if data["type"] == "base64":\n        with open(path, "wb") as f:\n            f.write(base64.b64decode(data["content"]))\n    else:\n        with open(path, "w", encoding="utf-8") as f:\n            f.write(data["content"])\n    print(f"  [+] Criado: {path}")\n\nprint("\\n--- Estrutura criada com sucesso! ---")\n\ntry:\n    print("\\nTentando compilar automaticamente (requer Maven)...")\n    subprocess.run(["mvn", "clean", "package"], check=True)\n    print("\\n[SUCESSO] Plugin compilado! Verifique a pasta 'target'.")\nexcept Exception:\n    print("\\n[AVISO] Maven não encontrado ou erro na compilação.")\n    print("Para compilar manualmente, instale o Maven e rode: mvn clean package")\n\ninput("\\nPressione Enter para sair...")\n`;
    
    const blob = new Blob([script], { type: 'text/plain' });
    saveAs(blob, `forjar_${activeProject.name.replace(/\s+/g, '_').toLowerCase()}.py`);
    addToast('SCRIPT BAIXADO', 'Execute o script para compilar o plugin.', 'compile');
    updateChallengeProgress(6); // Challenge 6: Exportar 1 projeto
    addXp(10);
  };

  useEffect(() => {
    if (selectedFile && activeProject) {
      setEditedContent(activeProject.files[selectedFile]);
    } else {
      setEditedContent(null);
    }
  }, [selectedFile, activeProject?.id]);

  const handleSaveFile = async () => {
    if (!activeProject || !selectedFile || editedContent === null) return;
    
    const updatedFiles = { ...activeProject.files, [selectedFile]: editedContent };
    await handleUpdateProject(activeProject.id, { files: updatedFiles });
    
    // Update local state immediately for better UX
    setActiveProject(prev => prev ? { ...prev, files: updatedFiles } : null);
    addToast('ARQUIVO SALVO', `O arquivo ${selectedFile} foi salvo com sucesso.`, 'save');
  };

  const togglePluginStatus = (id: string) => {
    setServerPlugins(prev => prev.map(p => {
      if (p.id === id) {
        return { ...p, status: p.status === 'active' ? 'disabled' : 'active' };
      }
      return p;
    }));
  };

  const removePlugin = (id: string) => {
    setServerPlugins(prev => prev.filter(p => p.id !== id));
  };

  const handleCheckout = async (priceId: string, type: 'subscription' | 'mana_pack', manaAmount?: number) => {
    try {
      const user = auth.currentUser;
      if (!user) return;
      
      const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          priceId,
          userId: user.uid,
          type,
          manaAmount,
        }),
      });

      const data = await response.json();

      if (data.error) {
        addToast('ERRO NO PAGAMENTO', data.error, 'magic');
        return;
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } catch (error) {
      console.error('Error during checkout:', error);
      addToast('ERRO NO PAGAMENTO', 'Não foi possível processar o pagamento.', 'magic');
    }
  };

  const resolvedTheme = theme === 'automatic'
    ? (new Date().getHours() >= 6 && new Date().getHours() < 18 ? 'light' : 'dark')
    : theme;

  return (
    <div className={cn("flex h-screen bg-zinc-950 text-zinc-100 overflow-hidden", resolvedTheme)}>
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed md:relative z-50 w-80 h-full mc-panel flex flex-col transition-transform duration-300",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
      )}>
        <div className="p-6 flex items-center justify-between md:block">
          <button 
            onClick={() => {
              setMessages([]);
              setActiveProject(null);
              setView('chat');
              setIsSidebarOpen(false);
            }}
            className="w-full flex items-center justify-center gap-2 py-3 mc-button-primary"
          >
            <Plus className="w-5 h-5" />
            <span className="font-pixel text-[10px]">NOVO PLUGIN</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 space-y-2">
          <h3 className="px-2 text-[10px] font-pixel text-zinc-500 mb-4">PROJETOS RECENTES</h3>
          {projects.map(project => (
            <button
              key={project.id}
              onClick={() => {
                setActiveProject(project);
                setView('chat');
              }}
              className={cn(
                "w-full text-left p-3 mc-border transition-colors group mb-2",
                activeProject?.id === project.id ? "bg-zinc-700 text-white" : "bg-zinc-800 hover:bg-zinc-700 text-zinc-400"
              )}
            >
              <div className="font-bold font-sans truncate">{project.name}</div>
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center gap-1 text-[10px] font-mono opacity-60">
                  <Tag className="w-3 h-3" /> v{project.version}
                </div>
                <span className={cn("text-[10px] px-2 py-0.5 font-pixel mc-border", getStatusConfig(project.status).className)}>
                  {getStatusConfig(project.status).label}
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="p-6 border-t-4 border-zinc-950 space-y-4">
          <button
            onClick={() => setView('dashboard')}
            className={cn(
              "w-full flex items-center justify-between p-3 mc-border transition-all mb-2",
              view === 'dashboard' ? "bg-zinc-700 text-white" : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            )}
          >
            <div className="flex items-center gap-2">
              <User className="w-5 h-5" />
              <span className="font-pixel text-[10px]">PAINEL DO USUÁRIO</span>
            </div>
          </button>

          <button
            onClick={() => setView('store')}
            className={cn(
              "w-full flex items-center justify-between p-3 mc-border transition-all mb-4",
              isPro 
                ? "bg-amber-900/30 text-amber-400 hover:bg-amber-900/50" 
                : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            )}
          >
            <div className="flex items-center gap-2">
              {isPro ? <Crown className="w-5 h-5" /> : <Store className="w-5 h-5" />}
              <span className="font-pixel text-[10px]">{isPro ? 'MESTRE ARTESÃO' : 'LOJA DE MANA'}</span>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-pixel bg-black/50 px-2 py-1">
              <Zap className="w-3 h-3 text-mana-400" />
              <span>{isPro ? '∞' : mana}</span>
            </div>
          </button>

          <div className="flex items-center gap-3">
            {auth.currentUser?.photoURL && auth.currentUser.photoURL.trim() !== '' ? (
              <img 
                src={auth.currentUser.photoURL} 
                className="w-10 h-10 mc-border"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-10 h-10 mc-border bg-zinc-800 flex items-center justify-center">
                <User className="w-5 h-5 text-zinc-400" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <div className="font-pixel text-[10px] truncate text-white">{auth.currentUser?.displayName}</div>
                <span className={cn(
                  "text-[8px] font-pixel px-1.5 py-0.5 mc-border shrink-0",
                  isPro ? "bg-ai-500/20 text-ai-400 border-ai-500/30" : "bg-zinc-800 text-zinc-400 border-zinc-700"
                )}>
                  {isPro ? 'PRO' : 'FREE'}
                </span>
              </div>
              <button 
                onClick={() => auth.signOut()}
                className="text-[10px] font-pixel text-zinc-500 hover:text-red-400 transition-colors mt-1"
              >
                SAIR DA CONTA
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative min-w-0">
        <ToastContainer toasts={toasts} removeToast={removeToast} />
        <header className="relative h-auto min-h-[4rem] py-2 mc-panel flex flex-row items-center justify-between px-4 md:px-8 z-50 gap-4 flex-wrap">
          <div className="flex flex-row items-center gap-4 w-auto min-w-0 shrink-0">
            <div className="flex items-center gap-3 w-auto justify-start min-w-0 shrink-0">
              <div className="flex items-center gap-3 shrink-0">
                <button 
                  className="md:hidden p-2 -ml-2 text-zinc-400 hover:text-white shrink-0"
                  onClick={() => setIsSidebarOpen(true)}
                >
                  <Menu className="w-6 h-6" />
                </button>
                <div className="w-8 h-8 bg-ai-600 mc-border flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <h2 className="font-pixel text-sm hidden sm:block">CraftMaster AI</h2>
              </div>
              {!activeProject ? (
                <div className="text-[10px] font-pixel text-zinc-500 hidden md:block">
                  CRIE OU SELECIONE UM PROJETO
                </div>
              ) : (
                <div className="flex items-center gap-2 md:gap-3 md:ml-4 md:pl-4 md:border-l-4 border-zinc-950 w-full md:w-auto overflow-x-auto no-scrollbar pb-1 min-w-0">
                  <div className="relative flex flex-col flex-1 min-w-[120px] shrink-0">
                  <input
                    type="text"
                    value={activeProject.name}
                    maxLength={20}
                    onChange={(e) => {
                      const newName = e.target.value;
                      handleUpdateProject(activeProject.id, { name: newName });
                      if (newName.trim() === "") {
                        setProjectNameError("Nome não pode ser vazio");
                      } else {
                        setProjectNameError("");
                      }
                    }}
                    className={cn(
                      "bg-zinc-950 mc-border px-2 py-1 text-xs font-pixel text-white focus:outline-none w-full",
                      projectNameError ? "border-red-500 focus:border-red-500" : "focus:border-ai-500"
                    )}
                    placeholder="Nome do Projeto"
                  />
                  {projectNameError && (
                    <span className="absolute -bottom-4 left-0 text-[8px] text-red-500 font-pixel whitespace-nowrap">
                      {projectNameError}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 bg-zinc-950 mc-border px-2 py-1 w-20 shrink-0">
                  <Tag className="w-3 h-3 text-zinc-500" />
                  <input 
                    type="text" 
                    value={activeProject.version}
                    onChange={(e) => handleUpdateProject(activeProject.id, { version: e.target.value })}
                    className="bg-transparent border-none text-xs font-mono text-zinc-300 w-full focus:outline-none p-0"
                    placeholder="1.0.0"
                  />
                </div>
                <select
                  value={activeProject.status}
                  onChange={(e) => handleUpdateProject(activeProject.id, { status: e.target.value as PluginProject['status'] })}
                  className={cn(
                    "text-[10px] font-pixel px-2 py-1.5 mc-border outline-none cursor-pointer appearance-none shrink-0",
                    getStatusConfig(activeProject.status).className
                  )}
                >
                    <option value="planning" className="bg-zinc-900 text-blue-400">Planejamento</option>
                    <option value="development" className="bg-zinc-900 text-yellow-400">Desenvolvimento</option>
                    <option value="testing" className="bg-zinc-900 text-purple-400">Testes</option>
                    <option value="completed" className="bg-zinc-900 text-ai-400">Concluído</option>
                  </select>
                </div>
              )}
              
              <div className="relative shrink-0 hidden md:block ml-2">
                <button
                  onClick={() => setShowThemeDropdown(!showThemeDropdown)}
                  className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 mc-border font-pixel text-[10px] hover:bg-zinc-700 transition-colors"
                >
                  <Archive className="w-4 h-4" />
                  TEMA: {theme.toUpperCase()} ▼
                </button>
                {showThemeDropdown && (
                  <div className="absolute top-full mt-2 left-0 w-48 bg-zinc-800 mc-border z-50 py-2 shadow-xl">
                    <button onClick={() => { setTheme('light'); setShowThemeDropdown(false); }} className="w-full text-left px-4 py-2 hover:bg-zinc-700 font-pixel text-[10px] text-zinc-300">☀️ Light (Surface)</button>
                    <button onClick={() => { setTheme('dark'); setShowThemeDropdown(false); }} className="w-full text-left px-4 py-2 hover:bg-zinc-700 font-pixel text-[10px] text-zinc-300">🌑 Dark (Cave)</button>
                    <button onClick={() => { setTheme('nether'); setShowThemeDropdown(false); }} className="w-full text-left px-4 py-2 hover:bg-zinc-700 font-pixel text-[10px] text-zinc-300">🔥 Nether</button>
                    <button onClick={() => { setTheme('end'); setShowThemeDropdown(false); }} className="w-full text-left px-4 py-2 hover:bg-zinc-700 font-pixel text-[10px] text-zinc-300">👁️ End</button>
                    <button onClick={() => { setTheme('forest'); setShowThemeDropdown(false); }} className="w-full text-left px-4 py-2 hover:bg-zinc-700 font-pixel text-[10px] text-zinc-300">🌳 Forest</button>
                    <button onClick={() => { setTheme('desert'); setShowThemeDropdown(false); }} className="w-full text-left px-4 py-2 hover:bg-zinc-700 font-pixel text-[10px] text-zinc-300">🏜️ Desert</button>
                    <button onClick={() => { setTheme('ocean'); setShowThemeDropdown(false); }} className="w-full text-left px-4 py-2 hover:bg-zinc-700 font-pixel text-[10px] text-zinc-300">🌊 Ocean</button>
                    <button onClick={() => { setTheme('automatic'); setShowThemeDropdown(false); }} className="w-full text-left px-4 py-2 hover:bg-zinc-700 font-pixel text-[10px] text-zinc-300">⏰ Automatic</button>
                  </div>
                )}
              </div>
            </div>

            {activeProject && (
              <nav className="flex items-center gap-2 bg-zinc-950 p-2 mc-border w-full md:w-auto overflow-x-auto no-scrollbar shrink-0">
                <button
                  onClick={() => setView('chat')}
                  className={cn(
                    "px-4 py-2 mc-button text-[10px] font-pixel transition-all",
                    view === 'chat' ? "bg-zinc-500 text-white" : "text-zinc-400"
                  )}
                >
                  CHAT
                </button>
                <button
                  onClick={() => setView('files')}
                  className={cn(
                    "px-4 py-2 mc-button text-[10px] font-pixel transition-all flex items-center gap-2",
                    view === 'files' ? "bg-zinc-500 text-white" : "text-zinc-400"
                  )}
                >
                  ARQUIVOS
                  {Object.keys(activeProject.files).length > 0 && (
                    <span className="w-4 h-4 bg-ai-500 text-[8px] text-white flex items-center justify-center mc-border">
                      {Object.keys(activeProject.files).length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setView('metrics')}
                  className={cn(
                    "px-4 py-2 mc-button text-[10px] font-pixel transition-all flex items-center gap-2",
                    view === 'metrics' ? "bg-zinc-500 text-white" : "text-zinc-400"
                  )}
                >
                  <Activity className="w-3 h-3" />
                  MÉTRICAS
                </button>
                <button
                  onClick={() => setView('server')}
                  className={cn(
                    "px-4 py-2 mc-button text-[10px] font-pixel transition-all flex items-center gap-2",
                    view === 'server' ? "bg-zinc-500 text-white" : "text-zinc-400"
                  )}
                >
                  <Server className="w-3 h-3" />
                  SERVIDOR
                </button>
              </nav>
            )}
          </div>
          
          <div className="flex items-center gap-2 md:gap-4 w-auto justify-end shrink-0">
            {activeProject && view === 'files' && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={downloadZip}
                  className="flex items-center gap-2 px-3 md:px-4 py-2 mc-button text-white shrink-0"
                >
                  <Archive className="w-4 h-4" />
                  <span className="hidden sm:inline font-pixel text-[10px]">PROJETO .ZIP</span>
                </button>
                <button
                  onClick={downloadAutomationScript}
                  className="flex items-center gap-2 px-3 md:px-4 py-2 mc-button-primary shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline font-pixel text-[10px]">SCRIPT DE FORJA</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <div className="flex-1 relative overflow-hidden">
          {view === 'dashboard' && (
            <Dashboard 
              mana={mana} 
              xp={xp}
              challenges={challenges}
              manaConsumption={manaConsumption}
              ecoMode={ecoMode}
              setEcoMode={setEcoMode}
              onBuyMana={() => setView('store')} 
              onManageSubscription={() => setView('store')} 
              onClaimReward={handleClaimReward}
              theme={theme}
            />
          )}
          {view === 'store' && (
            <div className="absolute inset-0 overflow-y-auto p-4 md:p-8 bg-zinc-950">
              <div className="max-w-6xl mx-auto space-y-16">
                
                {/* Header & Toggle */}
                <div className="text-center space-y-8">
                  <div className="w-20 h-20 bg-amber-500 mc-border mx-auto flex items-center justify-center mb-8">
                    <Store className="w-10 h-10 text-amber-950" />
                  </div>
                  <h2 className="text-3xl md:text-4xl font-pixel text-white">
                    Loja de Mana & Assinaturas
                  </h2>
                  <p className="text-zinc-400 max-w-2xl mx-auto font-sans">
                    Adquira Mana para forjar plugins mais complexos ou torne-se um Mestre Artesão para ter poder ilimitado.
                  </p>

                  <div className="flex items-center justify-center gap-4 pt-4">
                    <span className={`font-pixel text-xs ${!isAnnual ? 'text-white' : 'text-zinc-500'}`}>MENSAL</span>
                    <button 
                      onClick={() => setIsAnnual(!isAnnual)}
                      className="w-16 h-8 bg-zinc-900 mc-border relative flex items-center px-1"
                    >
                      <div className={`w-6 h-6 bg-amber-500 mc-border transition-transform ${isAnnual ? 'translate-x-8' : ''}`} />
                    </button>
                    <span className={`font-pixel text-xs flex items-center gap-2 ${isAnnual ? 'text-white' : 'text-zinc-500'}`}>
                      ANUAL <span className="text-amber-500 text-[8px] px-2 py-1 bg-amber-500/10 mc-border">2 MESES GRÁTIS</span>
                    </span>
                  </div>
                </div>

                {/* Subscriptions */}
                <div className="grid md:grid-cols-3 gap-6">
                  {/* Aprendiz */}
                  <div className="mc-panel p-6 flex flex-col relative overflow-hidden">
                    <div className="mb-6">
                      <h3 className="text-lg font-pixel mb-2 text-zinc-300">Aprendiz</h3>
                      <p className="text-zinc-400 font-sans text-sm h-10">Para iniciantes na forja.</p>
                    </div>
                    <div className="mb-6">
                      <span className="text-3xl font-pixel text-white">R$ {isAnnual ? '149,90' : '14,90'}</span>
                      <span className="text-zinc-500 ml-2 font-pixel text-[10px]">/{isAnnual ? 'ANO' : 'MÊS'}</span>
                    </div>
                    <ul className="space-y-4 mb-8 flex-1 font-sans text-sm">
                      <li className="flex items-start gap-3 text-zinc-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span><strong>300 mana/mês</strong> (acumulável até 1200)</span>
                      </li>
                      <li className="flex items-start gap-3 text-zinc-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>Acesso ao modelo básico</span>
                      </li>
                      <li className="flex items-start gap-3 text-zinc-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>Projetos públicos</span>
                      </li>
                      <li className="flex items-start gap-3 text-zinc-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>Suporte padrão</span>
                      </li>
                    </ul>
                    <button 
                      onClick={() => handleCheckout(isAnnual ? 'price_1TDept46BPl2KjPTt8s1AvbU' : 'price_1TDelE46BPl2KjPTgEBjMS69', 'subscription')}
                      className="w-full py-3 mc-button text-white font-pixel text-[10px]"
                    >
                      ASSINAR APRENDIZ
                    </button>
                  </div>

                  {/* Artesão */}
                  <div className="mc-panel bg-amber-950/20 p-6 flex flex-col relative overflow-hidden transform md:-translate-y-4">
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 bg-amber-500 text-amber-950 text-[8px] font-pixel px-4 py-1 mc-border border-t-0">
                      MAIS POPULAR
                    </div>
                    <div className="mb-6 mt-4">
                      <h3 className="text-lg font-pixel mb-2 text-amber-400">Artesão</h3>
                      <p className="text-zinc-400 font-sans text-sm h-10">Para desenvolvedores sérios.</p>
                    </div>
                    <div className="mb-6">
                      <span className="text-3xl font-pixel text-white">R$ {isAnnual ? '299,90' : '29,90'}</span>
                      <span className="text-zinc-500 ml-2 font-pixel text-[10px]">/{isAnnual ? 'ANO' : 'MÊS'}</span>
                    </div>
                    <ul className="space-y-4 mb-8 flex-1 font-sans text-sm">
                      <li className="flex items-start gap-3 text-zinc-300">
                        <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span><strong>Ilimitado</strong> (Fair use: 500 ger./mês)</span>
                      </li>
                      <li className="flex items-start gap-3 text-zinc-300">
                        <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>Modelo Gemini 3.1 Pro</span>
                      </li>
                      <li className="flex items-start gap-3 text-zinc-300">
                        <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>Ícones em alta resolução</span>
                      </li>
                      <li className="flex items-start gap-3 text-zinc-300">
                        <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>Projetos privados</span>
                      </li>
                      <li className="flex items-start gap-3 text-zinc-300">
                        <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>Suporte prioritário</span>
                      </li>
                    </ul>
                    <button 
                      onClick={() => handleCheckout(isAnnual ? 'price_1TDerK46BPl2KjPToiGfvWhD' : 'price_1TDenG46BPl2KjPTZjbsKAA4', 'subscription')}
                      className="w-full py-3 mc-button bg-amber-500 hover:bg-amber-400 text-amber-950 border-amber-700 font-pixel text-[10px]"
                    >
                      ASSINAR ARTESÃO
                    </button>
                  </div>

                  {/* Mestre */}
                  <div className="mc-panel bg-ai-900/20 p-6 flex flex-col relative overflow-hidden">
                    <div className="mb-6">
                      <h3 className="text-lg font-pixel mb-2 text-ai-400">Mestre</h3>
                      <p className="text-zinc-400 font-sans text-sm h-10">O poder supremo da forja.</p>
                    </div>
                    <div className="mb-6">
                      <span className="text-3xl font-pixel text-white">R$ {isAnnual ? '499,90' : '49,90'}</span>
                      <span className="text-zinc-500 ml-2 font-pixel text-[10px]">/{isAnnual ? 'ANO' : 'MÊS'}</span>
                    </div>
                    <ul className="space-y-4 mb-8 flex-1 font-sans text-sm">
                      <li className="flex items-start gap-3 text-zinc-300">
                        <CheckCircle2 className="w-4 h-4 text-ai-400 shrink-0 mt-0.5" />
                        <span><strong>Ilimitado</strong> (Sem limite de uso)</span>
                      </li>
                      <li className="flex items-start gap-3 text-zinc-300">
                        <CheckCircle2 className="w-4 h-4 text-ai-400 shrink-0 mt-0.5" />
                        <span>Tudo do plano Artesão</span>
                      </li>
                      <li className="flex items-start gap-3 text-zinc-300">
                        <CheckCircle2 className="w-4 h-4 text-ai-400 shrink-0 mt-0.5" />
                        <span>Modelos experimentais</span>
                      </li>
                      <li className="flex items-start gap-3 text-zinc-300">
                        <CheckCircle2 className="w-4 h-4 text-ai-400 shrink-0 mt-0.5" />
                        <span>Análises avançadas de código</span>
                      </li>
                      <li className="flex items-start gap-3 text-zinc-300">
                        <CheckCircle2 className="w-4 h-4 text-ai-400 shrink-0 mt-0.5" />
                        <span>Deploy automático no servidor de testes</span>
                      </li>
                    </ul>
                    <button 
                      onClick={() => handleCheckout(isAnnual ? 'price_1TDesC46BPl2KjPTpTGQAox5' : 'price_1TDeow46BPl2KjPTy7NmcppU', 'subscription')}
                      className="w-full py-3 mc-button bg-ai-600 hover:bg-ai-500 text-white border-ai-900 font-pixel text-[10px]"
                    >
                      ASSINAR MESTRE
                    </button>
                  </div>
                </div>

                {/* Mana Packages */}
                <div className="space-y-8 pt-8 border-t-4 border-zinc-800 border-dashed">
                  <div className="text-center">
                    <h3 className="text-2xl font-pixel text-white mb-2">Pacotes Avulsos de Mana</h3>
                    <p className="text-zinc-400 font-sans">A mana nunca expira, e você pode acumular quantas quiser.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { name: 'Poção Pequena', price: '4,90', mana: 50, bonus: 0, color: 'text-mana-400', bg: 'bg-mana-500/10', priceId: 'price_1TDmmz46BPl2KjPTmvVMezy8' },
                      { name: 'Poção Média', price: '9,90', mana: 100, bonus: 10, color: 'text-mana-400', bg: 'bg-mana-500/10', priceId: 'price_1TDegZ46BPl2KjPTFwca2a6Q' },
                      { name: 'Poção Grande', price: '19,90', mana: 250, bonus: 30, color: 'text-amber-400', bg: 'bg-amber-500/10', priceId: 'price_1TDmkP46BPl2KjPTi3imbH3d' },
                      { name: 'Poção Épica', price: '49,90', mana: 700, bonus: 100, color: 'text-ai-400', bg: 'bg-ai-500/10', priceId: 'price_1TDeiB46BPl2KjPT6TCVMnIm' },
                    ].map((pack) => (
                      <div key={pack.name} className="mc-panel p-4 flex flex-col items-center text-center group hover:-translate-y-1 transition-transform">
                        <div className={`w-12 h-12 ${pack.bg} mc-border flex items-center justify-center mb-4`}>
                          <Zap className={`w-6 h-6 ${pack.color}`} />
                        </div>
                        <h4 className="font-pixel text-[10px] mb-2">{pack.name}</h4>
                        <div className="font-pixel text-lg text-white mb-1">R$ {pack.price}</div>
                        <div className="font-sans text-sm text-zinc-300 mb-4">
                          <strong>{pack.mana} Mana</strong>
                          {pack.bonus > 0 && <div className="text-emerald-400 text-xs mt-1">+{pack.bonus} Bônus</div>}
                        </div>
                        <button 
                          onClick={() => handleCheckout(pack.priceId, 'mana_pack', pack.mana + pack.bonus)}
                          className="w-full py-2 mc-button-mana font-pixel text-[8px] mt-auto"
                        >
                          COMPRAR
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bonus & Loyalty */}
                <div className="space-y-8 pt-8 border-t-4 border-zinc-800 border-dashed">
                  <div className="text-center">
                    <h3 className="text-2xl font-pixel text-white mb-2">Sistema de Bônus e Fidelidade</h3>
                    <p className="text-zinc-400 font-sans">Ganhe recompensas por forjar e convidar amigos.</p>
                  </div>

                  <div className="grid md:grid-cols-3 gap-6">
                    <div className="mc-panel p-6 flex items-start gap-4">
                      <div className="w-10 h-10 bg-emerald-500/20 mc-border shrink-0 flex items-center justify-center">
                        <Users className="w-5 h-5 text-emerald-400" />
                      </div>
                      <div>
                        <h4 className="font-pixel text-xs mb-2 text-emerald-400">Indique um Amigo</h4>
                        <p className="font-sans text-sm text-zinc-400">Ganhe <strong className="text-white">50 mana</strong> para cada amigo que assinar qualquer plano através do seu link.</p>
                      </div>
                    </div>
                    <div className="mc-panel p-6 flex items-start gap-4">
                      <div className="w-10 h-10 bg-amber-500/20 mc-border shrink-0 flex items-center justify-center">
                        <Target className="w-5 h-5 text-amber-400" />
                      </div>
                      <div>
                        <h4 className="font-pixel text-xs mb-2 text-amber-400">Desafios Diários</h4>
                        <p className="font-sans text-sm text-zinc-400">Complete missões (ex: gerar 3 plugins hoje) e ganhe mana extra para suas forjas.</p>
                      </div>
                    </div>
                    <div className="mc-panel p-6 flex items-start gap-4">
                      <div className="w-10 h-10 bg-ai-500/20 mc-border shrink-0 flex items-center justify-center">
                        <Trophy className="w-5 h-5 text-ai-400" />
                      </div>
                      <div>
                        <h4 className="font-pixel text-xs mb-2 text-ai-400">Nível de Artesão</h4>
                        <p className="font-sans text-sm text-zinc-400">Quanto mais você usa, mais benefícios desbloqueia (descontos na loja, ícones exclusivos).</p>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {view === 'server' && (
            <div className="absolute inset-0 overflow-y-auto p-4 md:p-8">
              <div className="max-w-4xl mx-auto space-y-8">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-ai-600 mc-border flex items-center justify-center">
                      <Server className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h2 className="text-xl font-pixel">Gerenciador de Servidor</h2>
                      <p className="text-zinc-400 font-sans mt-1">Gerencie os plugins ativos no seu servidor de testes.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 bg-zinc-900 px-4 py-2 mc-border">
                    <div className="w-2 h-2 bg-ai-500 animate-pulse" />
                    <span className="text-[10px] font-pixel text-zinc-300">SERVIDOR ONLINE (LOCALHOST:25565)</span>
                  </div>
                </div>

                <div className="mc-panel overflow-hidden">
                  <div className="p-4 border-b-4 border-zinc-950 flex items-center justify-between bg-zinc-800">
                    <h3 className="font-pixel text-sm">Plugins Instalados ({serverPlugins.length})</h3>
                    <button className="text-[10px] mc-button-primary px-3 py-1.5 font-pixel">
                      + Instalar Plugin (.jar)
                    </button>
                  </div>
                  <div className="divide-y-4 divide-zinc-950">
                    {serverPlugins.map(plugin => (
                      <div key={plugin.id} className="p-4 flex items-center justify-between bg-zinc-800 hover:bg-zinc-700 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "w-10 h-10 flex items-center justify-center mc-border",
                            plugin.status === 'active' ? "bg-ai-900/50 text-ai-400" : "bg-zinc-900 text-zinc-500"
                          )}>
                            <Settings className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-bold font-sans flex items-center gap-2">
                              {plugin.name}
                              <span className="text-[10px] font-pixel text-zinc-400 bg-zinc-900 px-1.5 py-0.5 mc-border">v{plugin.version}</span>
                            </div>
                            <div className="text-[10px] font-pixel text-zinc-500 mt-1">por {plugin.author}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => togglePluginStatus(plugin.id)}
                            className={cn(
                              "p-2 mc-button flex items-center gap-2 text-[10px] font-pixel",
                              plugin.status === 'active' ? "bg-zinc-600 text-zinc-300" : "bg-ai-600 text-white"
                            )}
                          >
                            {plugin.status === 'active' ? (
                              <><Square className="w-3.5 h-3.5" /> Desativar</>
                            ) : (
                              <><Play className="w-3.5 h-3.5" /> Ativar</>
                            )}
                          </button>
                          <button
                            onClick={() => removePlugin(plugin.id)}
                            className="p-2 mc-button bg-red-900/50 text-red-400 hover:bg-red-900 hover:text-white"
                            title="Remover Plugin"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
          {view === 'metrics' && activeProject && (
            <div className="absolute inset-0 overflow-y-auto p-4 md:p-8">
              <div className="max-w-4xl mx-auto space-y-8">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-ai-600 mc-border flex items-center justify-center">
                    <Activity className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-pixel">Painel de Métricas Privado</h2>
                    <p className="text-zinc-400 font-sans mt-1">Acompanhe o uso do seu plugin em tempo real. Apenas você tem acesso a estes dados.</p>
                  </div>
                </div>

                <div className="mc-panel p-6 space-y-4">
                  <h3 className="text-sm font-pixel flex items-center gap-2">
                    <Info className="w-5 h-5 text-ai-500" />
                    Como integrar as métricas privadas?
                  </h3>
                  <p className="text-zinc-400 text-sm font-sans leading-relaxed">
                    O bStats é uma plataforma pública. Se você deseja métricas 100% privadas, você pode usar nosso sistema customizado. 
                    Adicione a classe abaixo ao seu plugin e chame <code className="bg-zinc-900 px-1.5 py-0.5 mc-border text-ai-400 font-mono text-xs">CraftMasterMetrics.start(this);</code> no seu <code className="bg-zinc-900 px-1.5 py-0.5 mc-border text-ai-400 font-mono text-xs">onEnable()</code>.
                  </p>
                  <div className="bg-zinc-950 mc-border p-4 overflow-x-auto">
                    <pre className="text-xs text-zinc-300 font-mono">
{`package \${seu_pacote};

import org.bukkit.Bukkit;
import org.bukkit.plugin.java.JavaPlugin;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

public class CraftMasterMetrics {
    public static void start(JavaPlugin plugin) {
        Bukkit.getScheduler().runTaskTimerAsynchronously(plugin, () -> {
            try {
                // Substitua YOUR_FIREBASE_PROJECT_ID pelo ID do seu projeto Firebase
                URL url = new URL("https://firestore.googleapis.com/v1/projects/YOUR_FIREBASE_PROJECT_ID/databases/(default)/documents/plugin_metrics");
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("POST");
                conn.setRequestProperty("Content-Type", "application/json");
                conn.setDoOutput(true);

                String json = "{\\"fields\\": {" +
                        "\\"projectId\\": {\\"stringValue\\": \\"${activeProject.id}\\"}," +
                        "\\"serverVersion\\": {\\"stringValue\\": \\"" + Bukkit.getVersion() + "\\"}," +
                        "\\"playersOnline\\": {\\"integerValue\\": \\"" + Bukkit.getOnlinePlayers().size() + "\\"}," +
                        "\\"timestamp\\": {\\"timestampValue\\": \\"" + java.time.Instant.now().toString() + "\\"}" +
                        "}}";

                try (OutputStream os = conn.getOutputStream()) {
                    byte[] input = json.getBytes(StandardCharsets.UTF_8);
                    os.write(input, 0, input.length);
                }
                conn.getResponseCode();
            } catch (Exception e) {
                // Ignora erros silenciosamente para não spammar o console do servidor
            }
        }, 20L * 60, 20L * 60 * 60); // Roda 1 min após iniciar, depois a cada 1 hora
    }
}`}
                    </pre>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="mc-panel p-6">
                    <div className="text-zinc-400 text-[10px] font-pixel mb-2">Servidores Ativos (24h)</div>
                    <div className="text-3xl font-pixel text-ai-400">0</div>
                  </div>
                  <div className="mc-panel p-6">
                    <div className="text-zinc-400 text-[10px] font-pixel mb-2">Total de Jogadores</div>
                    <div className="text-3xl font-pixel text-mana-400">0</div>
                  </div>
                  <div className="mc-panel p-6">
                    <div className="text-zinc-400 text-[10px] font-pixel mb-2">Versão Mais Usada</div>
                    <div className="text-3xl font-pixel text-purple-400">-</div>
                  </div>
                </div>

                <div className="mc-panel p-6 h-80 flex items-center justify-center">
                  <div className="text-center space-y-3">
                    <Activity className="w-10 h-10 text-zinc-700 mx-auto animate-pulse" />
                    <div className="text-zinc-400 font-pixel text-sm">Aguardando dados do plugin...</div>
                    <div className="text-zinc-500 text-xs font-sans max-w-sm mx-auto">Implemente a classe acima no seu plugin e inicie o servidor para ver os gráficos aparecerem aqui em tempo real.</div>
                  </div>
                </div>
              </div>
            </div>
          )}
          {view === 'chat' && (
            <div 
              ref={scrollRef}
              className="absolute inset-0 overflow-y-auto p-8 space-y-8 scroll-smooth"
            >
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center text-center max-w-2xl mx-auto space-y-6 mt-8 md:mt-16">
                  <div className="w-24 h-24 bg-ai-900 mc-border flex items-center justify-center">
                    <Bot className="w-12 h-12 text-ai-400" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-pixel mb-4 text-white">Bem-vindo, Desenvolvedor!</h1>
                    <p className="text-zinc-400 font-sans">
                      Eu sou o CraftMaster. Posso criar plugins complexos, otimizar seu código atual ou sugerir mecânicas inovadoras para o seu servidor.
                    </p>
                  </div>
                  <div className="flex sm:grid sm:grid-cols-2 gap-4 w-full overflow-x-auto no-scrollbar pb-4 snap-x">
                    {[
                      "Plugin de Economia com SQL",
                      "Sistema de Clans otimizado",
                      "Minigame de Arena 1v1",
                      "Anti-Cheat customizado"
                    ].map(suggestion => (
                      <button
                        key={suggestion}
                        onClick={() => setInput(suggestion)}
                        className="p-4 mc-panel hover:bg-zinc-800 transition-colors text-xs font-pixel text-left text-zinc-300 min-w-[200px] sm:min-w-0 shrink-0 snap-start"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <AnimatePresence initial={false}>
                {messages.map((msg, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "flex gap-4 max-w-4xl",
                      msg.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
                    )}
                  >
                    <div className="relative">
                      <div className={cn(
                        "w-10 h-10 flex-shrink-0 flex items-center justify-center mc-border relative z-10",
                        msg.role === 'user' ? "bg-zinc-800" : "bg-ai-900"
                      )}>
                        {msg.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5 text-ai-400" />}
                      </div>
                      {msg.role === 'model' && i === messages.length - 1 && justFinishedGenerating && (
                        <motion.div
                          className="absolute inset-0 bg-ai-500 rounded-sm z-0"
                          initial={{ scale: 1, opacity: 0.8 }}
                          animate={{ scale: 1.5, opacity: 0 }}
                          transition={{ duration: 1, repeat: 2, ease: "easeOut" }}
                        />
                      )}
                    </div>
                    <div className={cn(
                      "p-5 prose prose-invert max-w-none",
                      msg.role === 'user' ? "bg-ai-900/50 text-white mc-border" : "mc-panel"
                    )}>
                      <ReactMarkdown
                        components={{
                          img: ({ node, ...props }) => {
                            if (!props.src || props.src.trim() === '') return null;
                            return <img {...props} />;
                          }
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                      {msg.manaCost && (
                        <div className="mt-3 flex items-center gap-1.5 text-[10px] font-pixel text-mana-400 bg-mana-500/10 px-2 py-1 w-fit mc-border border-mana-500/20">
                          <Zap className="w-3 h-3" />
                          <span>Custo: {msg.manaCost} Mana</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              
              {isLoading && (
                <div className="flex gap-4 mr-auto animate-pulse">
                  <div className="w-10 h-10 mc-border bg-zinc-900 flex items-center justify-center">
                    <Loader2 className="w-5 h-5 animate-spin text-ai-500" />
                  </div>
                  <div className="p-5 mc-panel w-64 h-16" />
                </div>
              )}
            </div>
          )}
          {view === 'files' && (
            <div className="absolute inset-0 flex flex-col md:flex-row">
              <div className="w-full md:w-64 mc-panel p-4 space-y-1 overflow-y-auto shrink-0 max-h-48 md:max-h-none">
                <h3 className="text-[10px] font-pixel text-zinc-500 mb-4 px-2">Estrutura do Projeto</h3>
                {activeProject && Object.keys(activeProject.files).map(filePath => (
                  <button
                    key={filePath}
                    onClick={() => setSelectedFile(filePath)}
                    className={cn(
                      "w-full text-left p-2 mc-border text-[10px] font-pixel flex items-center gap-2 group transition-colors mb-1",
                      selectedFile === filePath ? "bg-zinc-700 text-white" : "bg-zinc-800 hover:bg-zinc-700 text-zinc-400"
                    )}
                  >
                    <FileCode className={cn(
                      "w-4 h-4",
                      selectedFile === filePath ? "text-ai-400" : "text-zinc-500 group-hover:text-zinc-400"
                    )} />
                    <span className="truncate">{filePath.split('/').pop()}</span>
                  </button>
                ))}
              </div>
              <div className="flex-1 bg-zinc-950 flex flex-col overflow-hidden">
                {selectedFile && activeProject ? (
                  <>
                    <div className="h-auto min-h-[3rem] py-2 mc-border flex flex-col sm:flex-row items-start sm:items-center justify-between px-4 sm:px-6 bg-zinc-800 gap-2 sm:gap-0">
                      <div className="flex items-center gap-2 text-xs font-mono text-zinc-400 truncate w-full sm:w-auto">
                        <ChevronRight className="w-3 h-3 shrink-0" /> <span className="truncate">{selectedFile}</span>
                      </div>
                      <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                        {editedContent !== activeProject.files[selectedFile] && (
                          <button
                            onClick={handleSaveFile}
                            className="flex items-center gap-2 px-3 py-1.5 mc-button-primary text-[10px] font-pixel transition-all"
                          >
                            <Save className="w-3.5 h-3.5" />
                            SALVAR ALTERAÇÕES
                          </button>
                        )}
                        <span className="text-[10px] text-zinc-500 font-pixel">
                          {editedContent !== activeProject.files[selectedFile] ? 'MODIFICADO' : 'SALVO'}
                        </span>
                      </div>
                    </div>
                    <div className="flex-1 overflow-hidden">
                      {selectedFile.endsWith('.png') ? (
                        <div className="flex items-center justify-center h-full overflow-auto p-6">
                          {activeProject.files[selectedFile] && activeProject.files[selectedFile].trim() !== '' ? (
                            <img src={activeProject.files[selectedFile]} alt="Ícone do Plugin" className="max-w-xs rounded-xl shadow-2xl" />
                          ) : (
                            <div className="text-zinc-500">Imagem não encontrada</div>
                          )}
                        </div>
                      ) : (
                        <Editor
                          height="100%"
                          language={selectedFile.endsWith('.xml') ? 'xml' : selectedFile.endsWith('.yml') ? 'yaml' : 'java'}
                          theme={theme === 'light' ? "vs-light" : "vs-dark"}
                          value={editedContent || ''}
                          onChange={(value) => setEditedContent(value || '')}
                          options={{
                            minimap: { enabled: false },
                            fontSize: 14,
                            fontFamily: "'JetBrains Mono', monospace",
                            padding: { top: 16, bottom: 16 },
                            scrollBeyondLastLine: false,
                            smoothScrolling: true,
                            cursorBlinking: "smooth",
                            cursorSmoothCaretAnimation: "on",
                            formatOnPaste: true,
                          }}
                        />
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-12 space-y-4">
                    <div className="w-16 h-16 bg-zinc-900 mc-border flex items-center justify-center">
                      <FileJson className="w-8 h-8 text-zinc-700" />
                    </div>
                    <h3 className="text-xl font-pixel text-zinc-400">Nenhum arquivo selecionado</h3>
                    <p className="text-zinc-500 max-w-xs font-sans">Selecione um arquivo na barra lateral para visualizar o código forjado.</p>
                  </div>
                )}
              </div>
              
              {/* Build Info Panel */}
              <div className="w-80 mc-panel p-6 space-y-6 overflow-y-auto">
                <div className="flex items-center gap-2 text-ai-500">
                  <Terminal className="w-5 h-5" />
                  <h3 className="font-pixel text-[10px]">BUILD & DEPLOY</h3>
                </div>
                
                <div className="space-y-4">
                  <div className="p-4 mc-border bg-zinc-900 space-y-3">
                    <div className="flex items-center gap-2 text-ai-400 text-[10px] font-pixel">
                      <Info className="w-3 h-3" /> POR QUE NÃO O .JAR DIRETO?
                    </div>
                    <p className="text-xs text-zinc-400 font-sans leading-relaxed">
                      Como seu Mestre de Forja, eu entrego o **código-fonte puro**. Gerar um .jar aqui seria arriscado e menos compatível. 
                    </p>
                    <p className="text-xs text-zinc-400 font-sans leading-relaxed">
                      Use o **Script de Forja** para compilar em 1 segundo na sua máquina com total segurança.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-[10px] font-pixel text-zinc-500">PASSO A PASSO</h4>
                    <ol className="space-y-3">
                      {[
                        "Baixe o Script de Forja (.py)",
                        "Coloque-o em uma pasta vazia",
                        "Execute: python forjar_plugin.py",
                        "Copie o .jar da pasta 'target'"
                      ].map((step, i) => (
                        <li key={i} className="flex gap-3 text-xs text-zinc-400 font-sans">
                          <span className="w-5 h-5 mc-border bg-zinc-800 flex items-center justify-center flex-shrink-0 text-zinc-500 font-pixel text-[8px]">
                            {i + 1}
                          </span>
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="pt-4 border-t-4 border-zinc-950">
                    <a 
                      href="https://maven.apache.org/download.cgi" 
                      target="_blank" 
                      className="flex items-center justify-between p-3 mc-button text-[10px] font-pixel text-zinc-400 hover:text-white transition-colors group"
                    >
                      <span>INSTALAR MAVEN</span>
                      <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {view === 'chat' && (
          <div className="p-4 md:p-8 bg-gradient-to-t from-zinc-950 via-zinc-950 to-transparent">
            <div className="max-w-4xl mx-auto relative">
              {!activeProject && showAdvancedSettings && (
                <div className="flex flex-wrap gap-3 mb-4 p-4 mc-panel">
                  <div className="w-full text-[10px] font-pixel text-zinc-500 mb-1">CONFIGURAÇÕES AVANÇADAS</div>
                  <button
                    onClick={() => setIsMultiVersion(!isMultiVersion)}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 mc-button text-[10px] font-pixel transition-all",
                      isMultiVersion 
                        ? "bg-ai-900/50 text-ai-400" 
                        : "text-zinc-400"
                    )}
                  >
                    <Layers className="w-4 h-4" />
                    MULTI-VERSÃO
                  </button>
                  <button
                    onClick={() => setEnableI18n(!enableI18n)}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 mc-button text-[10px] font-pixel transition-all",
                      enableI18n 
                        ? "bg-mana-900/50 text-mana-400" 
                        : "text-zinc-400"
                    )}
                  >
                    <Globe className="w-4 h-4" />
                    SUPORTE I18N
                  </button>
                </div>
              )}
              {activeProject && (
                <div className="flex gap-2 mb-4 overflow-x-auto no-scrollbar pb-2">
                  <button 
                    onClick={() => {
                      setInput("Crie testes unitários usando JUnit para os componentes críticos deste plugin.");
                    }} 
                    className="text-[10px] font-pixel mc-button px-3 py-2 text-zinc-300 flex items-center gap-1.5 transition-colors shrink-0"
                  >
                    <Code2 className="w-3.5 h-3.5 text-blue-400" /> GERAR TESTES (JUNIT)
                  </button>
                  <button 
                    onClick={() => {
                      setInput("Integre o bStats (métricas anônimas) neste plugin. Atualize o arquivo principal, o plugin.yml e o arquivo de dependências.");
                    }} 
                    className="text-[10px] font-pixel mc-button px-3 py-2 text-zinc-300 flex items-center gap-1.5 transition-colors shrink-0"
                  >
                    <Activity className="w-3.5 h-3.5 text-ai-400" /> ADICIONAR BSTATS
                  </button>
                  <button 
                    onClick={handleGenerateIcon} 
                    disabled={isLoading}
                    className="text-[10px] font-pixel mc-button disabled:opacity-50 px-3 py-2 text-zinc-300 flex items-center gap-1.5 transition-colors shrink-0"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-purple-400" /> GERAR ÍCONE (PIXEL ART)
                  </button>
                </div>
              )}
              <div className="relative">
                <Mascot className="absolute bottom-full right-8 z-50 flex items-end gap-4 pointer-events-none translate-y-2" />
                
                <div className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center gap-1 z-10">
                  {!activeProject && (
                    <button
                      onClick={() => setShowAdvancedSettings(!showAdvancedSettings)}
                      className={cn(
                        "p-1.5 mc-button transition-colors",
                        showAdvancedSettings ? "bg-zinc-700 text-white" : "text-zinc-400 hover:text-white"
                      )}
                      title="Configurações Avançadas"
                    >
                      <Plus className={cn("w-4 h-4 transition-transform", showAdvancedSettings && "rotate-45")} />
                    </button>
                  )}
                  <button
                    onClick={() => setShowAISelector(!showAISelector)}
                    className={cn(
                      "p-1.5 mc-button transition-colors",
                      showAISelector ? "bg-zinc-700 text-white" : "text-zinc-400 hover:text-white"
                    )}
                    title="Selecionar IA"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>

                {/* AI Selector Dropdown */}
                <AnimatePresence>
                  {showAISelector && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute left-0 bottom-full mb-2 w-48 bg-zinc-900 mc-border p-2 z-50 shadow-xl"
                    >
                      <div className="text-[10px] font-pixel text-zinc-500 mb-2 px-2">MODELO DE IA</div>
                      {[
                        { id: 'gemini', name: 'Gemini', cost: 1 },
                        { id: 'chatgpt', name: 'ChatGPT', cost: 3 },
                        { id: 'claude', name: 'Claude', cost: 4 },
                        { id: 'deepseek', name: 'DeepSeek', cost: 2 }
                      ].map(ai => (
                        <button
                          key={ai.id}
                          onClick={() => { setSelectedAI(ai.id); setShowAISelector(false); }}
                          className={cn(
                            "w-full text-left px-3 py-2 text-xs font-sans hover:bg-zinc-800 transition-colors flex items-center justify-between",
                            selectedAI === ai.id ? "text-ai-400" : "text-zinc-300"
                          )}
                        >
                          <div className="flex items-center gap-2">
                            <span>{ai.name}</span>
                            <span className="text-[8px] font-pixel text-mana-400 flex items-center gap-0.5" title="Custo base de Mana">
                              <Zap className="w-2 h-2" /> {ai.cost}
                            </span>
                          </div>
                          {selectedAI === ai.id && <CheckCircle2 className="w-3 h-3" />}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Descreva seu plugin ou peça uma melhoria..."
                  className={cn(
                    "w-full bg-zinc-950 mc-border py-3 pr-12 focus:outline-none focus:border-ai-500 transition-all resize-none font-sans text-sm text-white placeholder:text-zinc-600",
                    !activeProject ? "pl-20" : "pl-12"
                  )}
                  rows={1}
                />
                <button
                  onClick={handleSend}
                  disabled={isLoading || !input.trim()}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 mc-button-primary disabled:opacity-50"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex items-center justify-between mt-2 px-2">
                <span className="text-[9px] font-pixel text-zinc-500 flex items-center gap-1">
                  <Zap className="w-3 h-3 text-mana-500/50" />
                  Custo dinâmico: varia por modelo, tamanho da resposta e arquivos modificados.
                </span>
              </div>
            </div>
            <p className="text-center mt-4 text-[10px] text-zinc-600 font-pixel">
              CRAFTMASTER V1.0 • OTIMIZADO PARA PAPERMC 1.20.4+
            </p>
          </div>
        )}
      </main>
    </div>
  );
};
