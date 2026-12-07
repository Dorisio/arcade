// PostHog stub - feature flags disabled for now
interface PostHog {
  __loaded: boolean;
  init(apiKey: string, options?: Record<string, unknown>): void;
  identify(id: string): void;
  reset(): void;
  capture(event: string, properties?: Record<string, unknown>): void;
  onFeatureFlags(callback: () => void): void;
  getFeatureFlag(key: string): string | boolean | null;
}

const posthog: PostHog = {
  __loaded: false,
  init() {},
  identify() {},
  reset() {},
  capture() {},
  onFeatureFlags() {},
  getFeatureFlag() {
    return null;
  },
};

export default posthog;
