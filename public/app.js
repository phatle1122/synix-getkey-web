(function () {
  const params = new URLSearchParams(window.location.search);
  const adminSlug = (params.get("admin") || "synix").toLowerCase();
  const issuedSid = params.get("issued");
  const continueSid = params.get("continue");
  const errMsg = params.get("err");

  const state = {
    games: [],
    providers: [],
    downloads: [],
    selectedGame: null,
    selectedProviderId: null,
    selectedDuration: null,
    selectedTier: null
  };

  const errBanner = document.getElementById("errBanner");
  function showError(msg) {
    if (!msg) {
      errBanner.style.display = "none";
      return;
    }
    errBanner.textContent = msg;
    errBanner.style.display = "block";
  }

  if (errMsg) showError(errMsg);

  function providerLogoSvg(theme, badgeText) {
    if (theme === "ontops") {
      return `
        <svg width="76" height="26" viewBox="0 0 110 38" fill="none">
          <circle cx="55" cy="13" r="10" stroke="#ef3b3b" stroke-width="2.4" fill="rgba(239,59,59,0.12)"/>
          <path d="M55 6L60 17H50L55 6Z" fill="#ffffff"/>
          <circle cx="55" cy="14" r="2.2" fill="#ef3b3b"/>
          <text x="55" y="34" text-anchor="middle" fill="#ef4444" font-size="10.5" font-weight="800" letter-spacing="0.8">${badgeText || "ONTOLINK"}</text>
        </svg>`;
    }
    return `
      <svg width="84" height="26" viewBox="0 0 120 38" fill="none">
        <rect x="20" y="7" width="22" height="22" rx="6" fill="#18998b"/>
        <text x="31" y="23" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">A</text>
        <text x="49" y="23" fill="#23b5a5" font-size="14.5" font-weight="800">${badgeText || "AZLink"}</text>
      </svg>`;
  }

  function setupDropdown(rootId, triggerId, menuId) {
    const root = document.getElementById(rootId);
    const trigger = document.getElementById(triggerId);
    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      document.querySelectorAll(".custom-select.open").forEach((el) => {
        if (el !== root) el.classList.remove("open");
      });
      root.classList.toggle("open");
    });
    return {
      root,
      menu: document.getElementById(menuId),
      close: () => root.classList.remove("open")
    };
  }

  const gameDD = setupDropdown("gameDropdown", "gameTrigger", "gameMenu");
  const durDD = setupDropdown("durationDropdown", "durationTrigger", "durationMenu");
  const tierDD = setupDropdown("tierDropdown", "tierTrigger", "tierMenu");

  document.addEventListener("click", () => {
    document.querySelectorAll(".custom-select.open").forEach((el) => el.classList.remove("open"));
  });

  function renderGames() {
    gameDD.menu.innerHTML = "";
    state.games.forEach((g) => {
      const item = document.createElement("div");
      item.className = "select-option" + (state.selectedGame?.id === g.id ? " selected" : "");
      item.innerHTML = `<span>${g.name}</span><span>${state.selectedGame?.id === g.id ? "✓" : ""}</span>`;
      item.addEventListener("click", () => {
        selectGame(g);
        gameDD.close();
      });
      gameDD.menu.appendChild(item);
    });
  }

  function selectGame(g) {
    state.selectedGame = g;
    document.getElementById("gameSelectedText").textContent = g.name;
    const devInput = document.getElementById("deviceInput");
    devInput.max = g.maxDevicesAllowed || 2;
    if (Number(devInput.value) > Number(devInput.max)) devInput.value = devInput.max;

    state.selectedDuration = (g.durations && g.durations[0]?.label) || "1 Day";
    state.selectedTier = (g.tiers && g.tiers[0]) || "VIP";

    renderGames();
    renderDurations();
    renderTiers();
  }

  function renderDurations() {
    const durs = state.selectedGame?.durations || [{ label: "1 Day", hours: 24 }];
    document.getElementById("durationSelectedText").textContent = state.selectedDuration;
    durDD.menu.innerHTML = "";
    durs.forEach((d) => {
      const item = document.createElement("div");
      item.className = "select-option" + (state.selectedDuration === d.label ? " selected" : "");
      item.innerHTML = `<span>${d.label}</span><span>${state.selectedDuration === d.label ? "✓" : ""}</span>`;
      item.addEventListener("click", () => {
        state.selectedDuration = d.label;
        renderDurations();
        durDD.close();
      });
      durDD.menu.appendChild(item);
    });
  }

  function renderTiers() {
    const tiers = state.selectedGame?.tiers || ["VIP"];
    document.getElementById("tierSelectedText").textContent = state.selectedTier;
    tierDD.menu.innerHTML = "";
    tiers.forEach((t) => {
      const item = document.createElement("div");
      item.className = "select-option" + (state.selectedTier === t ? " selected" : "");
      item.innerHTML = `<span>${t}</span><span>${state.selectedTier === t ? "✓" : ""}</span>`;
      item.addEventListener("click", () => {
        state.selectedTier = t;
        renderTiers();
        tierDD.close();
      });
      tierDD.menu.appendChild(item);
    });
  }

  async function triggerGetKeyFlow(providerOverrideId) {
    showError("");
    if (!state.selectedGame) return showError("Vui lòng chọn game cần tạo key.");
    const pid = providerOverrideId || state.selectedProviderId;
    if (!pid) return showError("Cổng vượt link hiện đang bảo trì.");

    const btn = document.getElementById("startKeyBtn");
    const origHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span>Đang kết nối vuotlink.im...</span>`;
    document.querySelectorAll(".getkey-direct-card").forEach((c) => (c.disabled = true));

    try {
      const devices = Number(document.getElementById("deviceInput").value || 1);
      const resp = await fetch("/api/keys/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admin: adminSlug,
          gameId: state.selectedGame.id,
          providerId: pid,
          devices,
          duration: state.selectedDuration,
          tier: state.selectedTier
        })
      });
      const data = await resp.json();
      if (!data.ok) {
        showError(data.error || "Không thể khởi tạo link nhận key.");
        btn.disabled = false;
        btn.innerHTML = origHtml;
        document.querySelectorAll(".getkey-direct-card").forEach((c) => (c.disabled = false));
        return;
      }
      window.location.href = data.redirectUrl;
    } catch (e) {
      showError("Lỗi kết nối tới máy chủ phát hành key.");
      btn.disabled = false;
      btn.innerHTML = origHtml;
      document.querySelectorAll(".getkey-direct-card").forEach((c) => (c.disabled = false));
    }
  }

  function renderProviders() {
    const grid = document.getElementById("providerGrid");
    grid.innerHTML = "";
    const maxLim = state.providers[0]?.dailyLimit || 2;
    const reqSteps = state.providers[0]?.requiredSteps || 2;
    document.getElementById("providerLimitText").textContent = `Vượt đủ ${reqSteps} link vuotlink.im nhận 1 Key Auth • Tối đa ${maxLim} key/ngày`;

    state.providers.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isExhausted = p.remaining <= 0;
      btn.className = "getkey-direct-card" + (isExhausted ? " disabled" : "");
      btn.innerHTML = `
        <div class="gk-left">
          <div class="gk-icon-box">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
            </svg>
          </div>
          <div>
            <div class="gk-title">Ấn vào để Get Key (Bước 1/${reqSteps})</div>
            <div class="gk-sub">
              <span class="gk-domain-tag">vuotlink.im</span>
              <span>•</span>
              <span>Synix Cheats Auth</span>
            </div>
          </div>
        </div>
        <div class="gk-right">
          <span class="gk-quota">${p.remaining}/${p.dailyLimit} key</span>
          <span class="gk-arrow">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <line x1="7" y1="17" x2="17" y2="7"></line>
              <polyline points="7 7 17 7 17 17"></polyline>
            </svg>
          </span>
        </div>
      `;
      btn.addEventListener("click", () => {
        if (isExhausted) {
          showError(`Bạn đã nhận đủ ${p.dailyLimit}/${p.dailyLimit} key hôm nay qua ${p.name}.`);
          return;
        }
        state.selectedProviderId = p.id;
        triggerGetKeyFlow(p.id);
      });
      grid.appendChild(btn);
    });
  }

  function renderDownloads(title) {
    document.getElementById("apkModalTitle").textContent = title || "Tải Tất Cả ApkMod";
    const list = document.getElementById("dlList");
    list.innerHTML = "";
    state.downloads.forEach((d) => {
      const row = document.createElement("div");
      row.className = "dl-item";
      row.innerHTML = `
        <div>
          <span class="dl-tag">${d.tag || "APKMOD"}</span>
          <div class="dl-title">${d.title}</div>
          <div class="dl-sub">${d.subtitle || ""}</div>
        </div>
        <a class="dl-btn" href="${d.url}" target="_blank" rel="noopener">Tải xuống</a>
      `;
      list.appendChild(row);
    });
  }

  async function loadPortal() {
    const resp = await fetch(`/api/portal?admin=${encodeURIComponent(adminSlug)}`);
    const data = await resp.json();
    if (!data.ok) {
      showError("Không thể tải cấu hình cổng phát hành key.");
      return;
    }

    document.getElementById("pubName").textContent = data.publisher.name || "SYNIX";
    if (data.publisher.avatar) document.getElementById("pubAvatar").src = data.publisher.avatar;
    if (data.publisher.telegramUrl) document.getElementById("btnTele").href = data.publisher.telegramUrl;
    document.getElementById("btnAdmin").href = "/admin";

    state.games = data.games || [];
    state.providers = data.providers || [];
    state.downloads = data.downloads || [];

    if (state.games.length > 0) {
      selectGame(state.games[0]);
    }
    const availProv = state.providers.find((p) => p.remaining > 0) || state.providers[0];
    if (availProv) state.selectedProviderId = availProv.id;
    renderProviders();
    renderDownloads(data.publisher.apkPortalTitle);

    if (issuedSid) {
      await loadIssuedKey(issuedSid);
    } else if (continueSid) {
      await loadContinueStep2(continueSid);
    }
  }

  async function loadContinueStep2(sid) {
    const resp = await fetch(`/api/keys/session/${encodeURIComponent(sid)}`);
    const data = await resp.json();
    if (!data.ok) {
      showError(data.error || "Phiên vượt link không tồn tại hoặc đã hết hạn.");
      return;
    }
    if (data.issuedKey) {
      await loadIssuedKey(sid);
      return;
    }
    document.getElementById("formView").style.display = "none";
    document.getElementById("issuedView").style.display = "none";
    document.getElementById("step2View").style.display = "block";
    document.getElementById("s2Game").textContent = data.gameName;
    document.getElementById("s2Config").textContent = `${data.tier} • ${data.durationLabel} • ${data.devices} thiết bị`;

    const s2Err = document.getElementById("step2ErrBanner");
    if (errMsg) {
      s2Err.textContent = errMsg;
      s2Err.style.display = "block";
    }

    const btn2 = document.getElementById("continueStep2Btn");
    btn2.onclick = async () => {
      s2Err.style.display = "none";
      const orig = btn2.innerHTML;
      btn2.disabled = true;
      btn2.innerHTML = "<span>Đang mở Link 2/2 trên vuotlink.im...</span>";
      try {
        const r = await fetch("/api/keys/next-step", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sid })
        });
        const d = await r.json();
        if (!d.ok) {
          s2Err.textContent = d.error || "Không thể tạo Link 2/2.";
          s2Err.style.display = "block";
          btn2.disabled = false;
          btn2.innerHTML = orig;
          return;
        }
        window.location.href = d.redirectUrl;
      } catch {
        s2Err.textContent = "Lỗi kết nối máy chủ.";
        s2Err.style.display = "block";
        btn2.disabled = false;
        btn2.innerHTML = orig;
      }
    };
  }

  async function loadIssuedKey(sid) {
    const resp = await fetch(`/api/keys/issued/${encodeURIComponent(sid)}`);
    const data = await resp.json();
    if (!data.ok) {
      showError(data.error || "Không tìm thấy key.");
      return;
    }
    document.getElementById("formView").style.display = "none";
    document.getElementById("issuedView").style.display = "block";
    document.getElementById("issuedKeyCode").textContent = data.key;
    document.getElementById("metaGame").textContent = data.gameName;
    document.getElementById("metaTierDev").textContent = `${data.tier} • ${data.maxDevices} thiết bị`;
    document.getElementById("metaDuration").textContent = data.durationLabel;
    const expDate = new Date(data.expiresAt);
    document.getElementById("metaExpires").textContent = expDate.toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    });
  }

  document.getElementById("copyKeyBtn").addEventListener("click", async () => {
    const code = document.getElementById("issuedKeyCode").textContent;
    try {
      await navigator.clipboard.writeText(code);
      const btn = document.getElementById("copyKeyBtn");
      btn.textContent = "Đã sao chép!";
      setTimeout(() => (btn.textContent = "Sao chép"), 1800);
    } catch {
      prompt("Sao chép mã key:", code);
    }
  });

  document.getElementById("newKeyBtn").addEventListener("click", () => {
    window.location.href = `/keys/free?admin=${encodeURIComponent(adminSlug)}`;
  });

  document.getElementById("startKeyBtn").addEventListener("click", () => {
    triggerGetKeyFlow(state.selectedProviderId);
  });

  // Modal handlers
  const modal = document.getElementById("apkModal");
  document.getElementById("btnApkModal").addEventListener("click", () => modal.classList.add("show"));
  document.getElementById("closeModalBtn").addEventListener("click", () => modal.classList.remove("show"));
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.remove("show");
  });

  loadPortal();
})();
