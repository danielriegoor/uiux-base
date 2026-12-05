export type PlaybackIntent = "preview" | "manual";

type MediaMembership = {
  claim: (intent: PlaybackIntent) => boolean;
  release: () => void;
  dispose: () => void;
};

export type MediaGroup = { register: (stop: () => void) => MediaMembership };

export function createMediaGroup(): MediaGroup {
  const registered = new Map<symbol, () => void>();
  let owner: symbol | undefined;

  return {
    register(stop) {
      const token = Symbol();
      registered.set(token, stop);

      function release() {
        if (owner === token) owner = undefined;
      }

      return {
        claim(intent) {
          if (!registered.has(token)) return false;
          if (owner === token) return true;
          if (owner && intent === "preview") return false;
          const previous = owner && registered.get(owner);
          owner = token;
          previous?.();
          return owner === token;
        },
        release,
        dispose() {
          release();
          registered.delete(token);
        }
      };
    }
  };
}
