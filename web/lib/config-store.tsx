'use client';

import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

export type Tier = 'low' | 'medium' | 'high' | 'high_alt';
export type ProviderId = 'groq' | 'google' | 'openai' | 'anthropic' | 'deepseek';
export type RoutingMode = 'preset' | 'byok';
export type ClassifierMode = 'rules' | 'llm';

export interface TierModelSelection {
  provider: ProviderId;
  model: string;
}

export interface ProviderCatalogItem {
  id: ProviderId;
  name: string;
  badge: string;
  isByokRequired: boolean;
  keyPrefix: string;
  placeholder: string;
  docUrl: string;
  models: { id: string; name: string; costDesc: string }[];
}

export const PROVIDER_CATALOG: Record<ProviderId, ProviderCatalogItem> = {
  groq: {
    id: 'groq',
    name: 'Groq',
    badge: 'Free Tier Available',
    isByokRequired: false,
    keyPrefix: 'gsk_',
    placeholder: 'gsk_...',
    docUrl: 'https://console.groq.com/keys',
    models: [
      { id: 'qwen/qwen3.8-27b', name: 'Qwen 3.8 27B', costDesc: 'Free tier (Recommended) / High efficiency & reasoning' },
      { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B Versatile', costDesc: 'Free tier / Fast LPU' },
      { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant', costDesc: 'Free tier / Ultra-low latency' },
      { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B (32k)', costDesc: 'Free tier / MoE architecture' },
      { id: 'gemma2-9b-it', name: 'Gemma 2 9B IT', costDesc: 'Free tier / Google open weights' },
    ],
  },
  google: {
    id: 'google',
    name: 'Google AI Studio',
    badge: 'Free Tier Available',
    isByokRequired: false,
    keyPrefix: 'AIza',
    placeholder: 'AIzaSy...',
    docUrl: 'https://aistudio.google.com/app/apikey',
    models: [
      { id: 'gemini-3.6-flash', name: 'Gemini 3.6 Flash', costDesc: 'Free tier / High speed multimodal' },
      { id: 'gemini-2.0-flash-lite', name: 'Gemini 2.0 Flash Lite', costDesc: 'Free tier / Fastest/cheapest' },
      { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', costDesc: 'Free tier / Next-gen agentic' },
      { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', costDesc: '1M+ context window' },
    ],
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    badge: 'BYOK Required',
    isByokRequired: true,
    keyPrefix: 'sk-',
    placeholder: 'sk-...',
    docUrl: 'https://platform.openai.com/api-keys',
    models: [
      { id: 'gpt-6.1-terra', name: 'GPT-6.1 Terra', costDesc: '$1 / $5 per 1M tokens' },
      { id: 'gpt-5.5', name: 'GPT-5.5', costDesc: '$5 / $30 per 1M tokens' },
      { id: 'gpt-5.5-pro', name: 'GPT-5.5 Pro', costDesc: '$30 / $180 per 1M frontier' },
      { id: 'gpt-4o', name: 'GPT-4o Omnimodel', costDesc: 'Flagship general intelligence' },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini', costDesc: 'Cost-efficient frontier model' },
      { id: 'o3-mini', name: 'o3-mini', costDesc: 'Deep reasoning / coding' },
      { id: 'o1', name: 'o1 Reasoning', costDesc: 'Full chain-of-thought reasoning' },
    ],
  },
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic',
    badge: 'BYOK Required',
    isByokRequired: true,
    keyPrefix: 'sk-ant-',
    placeholder: 'sk-ant-...',
    docUrl: 'https://console.anthropic.com/settings/keys',
    models: [
      { id: 'claude-fable-5-2', name: 'Claude Fable 5.2', costDesc: '$8 / $40 per 1M Mythos flagship' },
      { id: 'claude-opus-5-5', name: 'Claude Opus 5.5', costDesc: '$4 / $20 per 1M agentic reasoning' },
      { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', costDesc: '$2 / $10 per 1M balanced coding' },
      { id: 'claude-3-5-haiku', name: 'Claude 3.5 Haiku', costDesc: 'Sub-second lightweight execution' },
    ],
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    badge: 'BYOK Required',
    isByokRequired: true,
    keyPrefix: 'sk-',
    placeholder: 'sk-...',
    docUrl: 'https://platform.deepseek.com/api_keys',
    models: [
      { id: 'deepseek-flash', name: 'DeepSeek V4.1 Flash', costDesc: '$0.15 / $0.60 per 1M off-peak' },
      { id: 'deepseek-chat', name: 'DeepSeek V3 Chat', costDesc: '671B MoE model' },
      { id: 'deepseek-reasoner', name: 'DeepSeek R1 Reasoner', costDesc: 'Open reasoning & math' },
    ],
  },
};

export const DEFAULT_TIER_MODELS: Record<Tier, TierModelSelection> = {
  low: { provider: 'groq', model: 'qwen/qwen3.8-27b' },
  medium: { provider: 'google', model: 'gemini-3.6-flash' },
  high: { provider: 'openai', model: 'gpt-6.1-terra' },
  high_alt: { provider: 'anthropic', model: 'claude-fable-5-2' },
};

const SESSION_STORAGE_KEY = 'token_pilot_session_byok_keys';
const LOCAL_STORAGE_TIER_MODELS = 'token_pilot_tier_models';
const LOCAL_STORAGE_ROUTING_MODE = 'token_pilot_routing_mode';
const LOCAL_STORAGE_CLASSIFIER_MODE = 'token_pilot_classifier_mode';
const LOCAL_STORAGE_LLM_CLASSIFIER_PROVIDER = 'token_pilot_llm_classifier_provider';
const LOCAL_STORAGE_LLM_CLASSIFIER_MODEL = 'token_pilot_llm_classifier_model';
const SESSION_STORAGE_LLM_CLASSIFIER_KEY = 'token_pilot_llm_classifier_key';

interface ConfigContextValue {
  routingMode: RoutingMode;
  setRoutingMode: (mode: RoutingMode) => void;
  classifierMode: ClassifierMode;
  setClassifierMode: (mode: ClassifierMode) => void;
  llmClassifierProvider: ProviderId;
  setLlmClassifierProvider: (provider: ProviderId) => void;
  llmClassifierModel: string;
  setLlmClassifierModel: (model: string) => void;
  llmClassifierApiKey: string;
  setLlmClassifierApiKey: (key: string) => void;
  tierModels: Record<Tier, TierModelSelection>;
  setTierModel: (tier: Tier, selection: TierModelSelection) => void;
  resetTierModels: () => void;
  apiKeys: Record<ProviderId, string>;
  setApiKey: (provider: ProviderId, key: string) => void;
  rememberInSession: boolean;
  setRememberInSession: (remember: boolean) => void;
  clearAllKeys: () => void;
  activeKeyCount: number;
  getActiveUserApiKeys: () => Record<string, string>;
  getTierModelOverrides: () => Partial<Record<Tier, { model: string; provider: string }>>;
  getEffectiveClassifierKey: () => string;
}

const ConfigContext = createContext<ConfigContextValue | null>(null);

export function ConfigProvider({ children }: { children: React.ReactNode }) {
  // 0. Routing Mode: 'preset' (default free tier demo) vs 'byok' (custom user keys & model overrides)
  const [routingMode, setRoutingModeState] = useState<RoutingMode>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(LOCAL_STORAGE_ROUTING_MODE);
        if (saved === 'preset' || saved === 'byok') return saved;
      } catch {
        // Ignore
      }
    }
    return 'preset';
  });

  const setRoutingMode = useCallback((mode: RoutingMode) => {
    setRoutingModeState(mode);
    try {
      localStorage.setItem(LOCAL_STORAGE_ROUTING_MODE, mode);
    } catch {
      // Ignore
    }
  }, []);

  // Classifier Mode: 'rules' (weighted feature vector) vs 'llm' (Qwen 3.8 27B on Groq by default)
  const [classifierMode, setClassifierModeState] = useState<ClassifierMode>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(LOCAL_STORAGE_CLASSIFIER_MODE);
        if (saved === 'rules' || saved === 'llm') return saved;
      } catch {
        // Ignore
      }
    }
    return 'rules';
  });

  // LLM Classifier Provider, Model, and Key
  const [llmClassifierProvider, setLlmClassifierProviderState] = useState<ProviderId>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(LOCAL_STORAGE_LLM_CLASSIFIER_PROVIDER);
        if (
          saved &&
          (saved === 'google' ||
            saved === 'groq' ||
            saved === 'openai' ||
            saved === 'anthropic' ||
            saved === 'deepseek')
        ) {
          return saved as ProviderId;
        }
      } catch {
        // Ignore
      }
    }
    return 'groq';
  });

  const [llmClassifierModel, setLlmClassifierModelState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(LOCAL_STORAGE_LLM_CLASSIFIER_MODEL);
        if (saved) return saved === 'qwen/qwen3.6-27b' ? 'qwen/qwen3.8-27b' : saved;
      } catch {
        // Ignore
      }
    }
    return 'qwen/qwen3.8-27b';
  });

  const [llmClassifierApiKey, setLlmClassifierApiKeyState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = sessionStorage.getItem(SESSION_STORAGE_LLM_CLASSIFIER_KEY);
        if (saved) return saved;
      } catch {
        // Ignore
      }
    }
    return '';
  });

  const setLlmClassifierProvider = useCallback((provider: ProviderId) => {
    setLlmClassifierProviderState(provider);
    let defaultModel = 'qwen/qwen3.8-27b';
    if (provider === 'google') defaultModel = 'gemini-3.6-flash';
    if (provider === 'groq') defaultModel = 'qwen/qwen3.8-27b';
    if (provider === 'openai') defaultModel = 'gpt-4o-mini';
    if (provider === 'anthropic') defaultModel = 'claude-3-5-haiku';
    if (provider === 'deepseek') defaultModel = 'deepseek-chat';
    setLlmClassifierModelState(defaultModel);

    try {
      localStorage.setItem(LOCAL_STORAGE_LLM_CLASSIFIER_PROVIDER, provider);
      localStorage.setItem(LOCAL_STORAGE_LLM_CLASSIFIER_MODEL, defaultModel);
    } catch {
      // Ignore
    }
  }, []);

  const setLlmClassifierModel = useCallback((model: string) => {
    setLlmClassifierModelState(model);
    try {
      localStorage.setItem(LOCAL_STORAGE_LLM_CLASSIFIER_MODEL, model);
    } catch {
      // Ignore
    }
  }, []);

  const setLlmClassifierApiKey = useCallback((key: string) => {
    setLlmClassifierApiKeyState(key);
    try {
      if (key) {
        sessionStorage.setItem(SESSION_STORAGE_LLM_CLASSIFIER_KEY, key);
      } else {
        sessionStorage.removeItem(SESSION_STORAGE_LLM_CLASSIFIER_KEY);
      }
    } catch {
      // Ignore
    }
  }, []);

  // 1. Tier models (can be persisted to localStorage as it only contains model name choices, not secrets)
  const [tierModels, setTierModelsState] = useState<Record<Tier, TierModelSelection>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(LOCAL_STORAGE_TIER_MODELS);
        if (saved) {
          const parsed = JSON.parse(saved) as Record<Tier, TierModelSelection>;
          for (const tier of Object.keys(parsed) as Tier[]) {
            if (parsed[tier]?.model === 'qwen/qwen3.6-27b') {
              parsed[tier] = { ...parsed[tier], model: 'qwen/qwen3.8-27b' };
            } else if (parsed[tier]?.model === 'claude-opus-4-8') {
              parsed[tier] = { ...parsed[tier], model: 'claude-fable-5-2' };
            } else if ((parsed[tier]?.model === 'gpt-5.5-pro' || parsed[tier]?.model === 'gpt-5.5') && tier === 'high') {
              parsed[tier] = { ...parsed[tier], model: 'gpt-6.1-terra' };
            } else if (parsed[tier]?.model === 'deepseek-v4-flash') {
              parsed[tier] = { ...parsed[tier], model: 'deepseek-flash' };
            }
          }
          return parsed;
        }
      } catch {
        // Ignore
      }
    }
    return DEFAULT_TIER_MODELS;
  });

  // 2. BYOK API Keys (Strict Security Protocol: In-memory only by default. Session storage only with explicit opt-in)
  const [rememberInSession, setRememberInSessionState] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        return sessionStorage.getItem(SESSION_STORAGE_KEY) !== null;
      } catch {
        // Ignore
      }
    }
    return false;
  });

  const [apiKeys, setApiKeysState] = useState<Record<ProviderId, string>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
        if (saved) return JSON.parse(saved);
      } catch {
        // Ignore
      }
    }
    return {
      groq: '',
      google: '',
      openai: '',
      anthropic: '',
      deepseek: '',
    };
  });

  const setTierModel = useCallback((tier: Tier, selection: TierModelSelection) => {
    setTierModelsState((prev) => {
      const updated = { ...prev, [tier]: selection };
      try {
        localStorage.setItem(LOCAL_STORAGE_TIER_MODELS, JSON.stringify(updated));
      } catch {
        // Ignore
      }
      return updated;
    });
  }, []);

  const resetTierModels = useCallback(() => {
    setTierModelsState(DEFAULT_TIER_MODELS);
    try {
      localStorage.removeItem(LOCAL_STORAGE_TIER_MODELS);
    } catch {
      // Ignore
    }
  }, []);

  const setApiKey = useCallback((provider: ProviderId, key: string) => {
    setApiKeysState((prev) => {
      const updated = { ...prev, [provider]: key };
      if (rememberInSession) {
        try {
          sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // Ignore
        }
      }
      return updated;
    });
  }, [rememberInSession]);

  const setRememberInSession = useCallback((remember: boolean) => {
    setRememberInSessionState(remember);
    if (remember) {
      try {
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(apiKeys));
      } catch {
        // Ignore
      }
    } else {
      try {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } catch {
        // Ignore
      }
    }
  }, [apiKeys]);

  const clearAllKeys = useCallback(() => {
    const emptyKeys: Record<ProviderId, string> = {
      groq: '',
      google: '',
      openai: '',
      anthropic: '',
      deepseek: '',
    };
    setApiKeysState(emptyKeys);
    setRememberInSessionState(false);
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  // In 'preset' mode, we use server keys only. In 'byok' mode, we send the user's active keys.
  const getActiveUserApiKeys = useCallback(() => {
    if (routingMode === 'preset') {
      return {};
    }
    const active: Record<string, string> = {};
    for (const [provider, key] of Object.entries(apiKeys)) {
      if (key && key.trim().length > 0) {
        active[provider] = key.trim();
      }
    }
    return active;
  }, [apiKeys, routingMode]);

  // In 'preset' mode, default routing rules apply. In 'byok' mode, user overrides apply.
  const getTierModelOverrides = useCallback(() => {
    if (routingMode === 'preset') {
      return {};
    }
    const overrides: Partial<Record<Tier, { model: string; provider: string }>> = {};
    for (const [t, sel] of Object.entries(tierModels) as [Tier, TierModelSelection][]) {
      const defaultSel = DEFAULT_TIER_MODELS[t];
      if (sel.provider !== defaultSel.provider || sel.model !== defaultSel.model) {
        overrides[t] = { model: sel.model, provider: sel.provider };
      }
    }
    return overrides;
  }, [tierModels, routingMode]);

  const setClassifierMode = useCallback((mode: ClassifierMode) => {
    setClassifierModeState(mode);
    try {
      localStorage.setItem(LOCAL_STORAGE_CLASSIFIER_MODE, mode);
    } catch {
      // Ignore
    }
  }, []);

  const getEffectiveClassifierKey = useCallback(() => {
    if (llmClassifierApiKey && llmClassifierApiKey.trim().length > 0) {
      return llmClassifierApiKey.trim();
    }
    const byokKey = apiKeys[llmClassifierProvider];
    if (byokKey && byokKey.trim().length > 0) {
      return byokKey.trim();
    }
    return '';
  }, [llmClassifierApiKey, apiKeys, llmClassifierProvider]);

  const activeKeyCount = useMemo(() => {
    return Object.values(apiKeys).filter((k) => k && k.trim().length > 0).length;
  }, [apiKeys]);

  const value = useMemo(
    () => ({
      routingMode,
      setRoutingMode,
      classifierMode,
      setClassifierMode,
      llmClassifierProvider,
      setLlmClassifierProvider,
      llmClassifierModel,
      setLlmClassifierModel,
      llmClassifierApiKey,
      setLlmClassifierApiKey,
      tierModels,
      setTierModel,
      resetTierModels,
      apiKeys,
      setApiKey,
      rememberInSession,
      setRememberInSession,
      clearAllKeys,
      activeKeyCount,
      getActiveUserApiKeys,
      getTierModelOverrides,
      getEffectiveClassifierKey,
    }),
    [
      routingMode,
      setRoutingMode,
      classifierMode,
      setClassifierMode,
      llmClassifierProvider,
      setLlmClassifierProvider,
      llmClassifierModel,
      setLlmClassifierModel,
      llmClassifierApiKey,
      setLlmClassifierApiKey,
      tierModels,
      setTierModel,
      resetTierModels,
      apiKeys,
      setApiKey,
      rememberInSession,
      setRememberInSession,
      clearAllKeys,
      activeKeyCount,
      getActiveUserApiKeys,
      getTierModelOverrides,
      getEffectiveClassifierKey,
    ],
  );

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>;
}

export function useConfigStore(): ConfigContextValue {
  const context = useContext(ConfigContext);
  if (!context) {
    throw new Error('useConfigStore must be used within a ConfigProvider');
  }
  return context;
}
