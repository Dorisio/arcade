import { vi } from "vitest";

class PostHog {
  capture = vi.fn();
  identify = vi.fn();
  reset = vi.fn();
  reloadFeatureFlags = vi.fn();
  getFeatureFlag = vi.fn(() => undefined);
  isFeatureEnabled = vi.fn(() => false);
  onFeatureFlags = vi.fn();
}

const posthog = new PostHog();

export default posthog;
