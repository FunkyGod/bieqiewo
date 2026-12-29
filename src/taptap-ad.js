// TapTap 开发者平台 H5 专用：结算页可选激励视频（主动点击、完整观看才发奖、无 SDK/失败自动降级）
// 复用官方 `taptap-cli development template ad-manager` 生成的 createTapAdManager。
(function () {
  var resultEl = document.getElementById('result');
  var scoreEl = document.getElementById('rating-score');
  var boxEl = document.getElementById('tap-ad-box');
  var btnEl = document.getElementById('tap-ad-double');
  var statusEl = document.getElementById('tap-ad-status');
  if (!resultEl || !scoreEl || !boxEl || !btnEl || !statusEl) return;

  var manager = null;
  var pending = false;
  var rewarded = false;
  var lastResultVisible = !resultEl.classList.contains('hidden');

  function sdkAvailable() {
    return !!(
      window.tap &&
      typeof window.tap.createRewardedVideoAd === 'function' &&
      typeof window.createTapAdManager === 'function'
    );
  }

  function setStatus(text) {
    statusEl.textContent = text || '';
  }

  function refresh() {
    if (!sdkAvailable()) {
      boxEl.classList.add('hidden');
      btnEl.disabled = false;
      managementReset();
      return;
    }
    boxEl.classList.remove('hidden');
    btnEl.disabled = pending || rewarded;
    if (pending) {
      btnEl.textContent = '视频加载中…';
    } else if (rewarded) {
      btnEl.textContent = '已领取双倍得分';
    } else {
      btnEl.textContent = '📺 看视频 · 本局得分翻倍';
    }
  }

  function managementReset() {
    pending = false;
  }

  function resetForNewResult() {
    pending = false;
    rewarded = false;
    setStatus('');
    refresh();
  }

  function baseScore() {
    var st = window.__state;
    return st && typeof st.score === 'number' ? st.score : 0;
  }

  function applyReward() {
    if (rewarded) return;
    rewarded = true;
    var score = baseScore();
    scoreEl.innerHTML = (score * 2) + '<small>分</small>';
    setStatus('已观看完整视频，本局得分翻倍！下一局奖励会重新刷新');
    refresh();
  }

  function showAd() {
    if (pending || rewarded || !sdkAvailable()) return;
    pending = true;
    setStatus('');
    refresh();
    try {
      if (!manager) {
        manager = window.createTapAdManager(window.tap.createRewardedVideoAd);
      }
      manager
        .showRewarded()
        .then(function (ended) {
          pending = false;
          if (ended) {
            applyReward();
          } else {
            setStatus('未看完视频，本次不发奖励，可直接继续游戏');
            refresh();
          }
        })
        .catch(function (err) {
          pending = false;
          var raw = err && err.errCode !== undefined ? err.errCode : err && err.errno;
          var code = Number(raw);
          console.warn('[tap-ads] rewarded ad unavailable, continue normally:', code, err && err.errMsg ? err.errMsg : err);
          setStatus('视频暂时不可用（' + (Number.isFinite(code) ? code : '无填充') + '），不影响正常游戏');
          refresh();
        });
    } catch (err) {
      pending = false;
      console.warn('[tap-ads] failed to create rewarded ad:', err);
      setStatus('视频暂时不可用，不影响正常游戏');
      refresh();
    }
  }

  btnEl.addEventListener('click', function (e) {
    e.stopPropagation();
    showAd();
  });

  // 每次进入结算页重置本局领取状态；保留同一局结果展示
  var observer = new MutationObserver(function () {
    var visible = !resultEl.classList.contains('hidden');
    if (visible && !lastResultVisible) resetForNewResult();
    else if (visible) refresh();
    lastResultVisible = visible;
  });
  observer.observe(resultEl, { attributes: true, attributeFilter: ['class'] });

  window.__tapRewarded = {
    isAvailable: sdkAvailable,
    isRewarded: function () { return rewarded; },
    isPending: function () { return pending; },
    show: showAd,
    refresh: refresh,
  };

  refresh();
})();
