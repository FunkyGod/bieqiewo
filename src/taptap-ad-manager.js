// AdManager.js — generated from live TapTap ad configuration.
// App: 1214127, orientation: 1, selected ad space: 1065042
// The SDK factory is injected so this file does not invent a runtime API.
const AD_CONFIG = Object.freeze({
  appId: '1214127',
  spaceId: '1065042',
  orientation: Number('1'),
});

function createAdManager(createRewardedVideoAd) {
  if (typeof createRewardedVideoAd !== 'function') {
    throw new Error('createRewardedVideoAd from the current runtime SDK is required');
  }
  const rewarded = createRewardedVideoAd({ adUnitId: AD_CONFIG.spaceId });
  let closeHandlerInstalled = false;
  let pending = null;
  let showing = false;

  function settle(result) {
    const current = pending;
    pending = null;
    if (current) current.resolve(Boolean(result && result.isEnded));
  }

  function installCloseHandler() {
    if (closeHandlerInstalled || typeof rewarded.onClose !== 'function') return;
    closeHandlerInstalled = true;
    rewarded.onClose((result) => settle(result));
    if (typeof rewarded.onError === 'function') {
      rewarded.onError((error) => {
        const current = pending;
        pending = null;
        if (current) current.reject(error);
      });
    }
  }

  return {
    config: AD_CONFIG,
    async showRewarded() {
      if (showing) throw new Error('rewarded ad is already showing');
      showing = true;
      try {
        await rewarded.load();
        installCloseHandler();
        return await new Promise((resolve, reject) => {
          pending = { resolve, reject };
          Promise.resolve()
            .then(() => rewarded.show())
            .catch((error) => {
              if (pending && pending.reject === reject) pending = null;
              reject(error);
            });
        });
      } finally {
        showing = false;
      }
    },
  };
}

globalThis.createTapAdManager = createAdManager;
