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

    state.selectedDuration = (g.durations && g.durations[0]?.label) || "24 Hours";
    state.selectedTier = (g.tiers && g.tiers[0]) || "VIP";

    renderGames();
    renderDurations();
    renderTiers();
  }

  function renderDurations() {
    const durs = state.selectedGame?.durations || [{ label: "24 Hours", hours: 24 }];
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
        return;
      }
      window.location.href = data.redirectUrl;
    } catch (e) {
      showError("Lỗi kết nối tới máy chủ phát hành key.");
      btn.disabled = false;
      btn.innerHTML = origHtml;
    }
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

    state.games = data.games || [];
    state.providers = data.providers || [];
    state.downloads = data.downloads || [];

    if (state.games.length > 0) {
      selectGame(state.games[0]);
    }
    const availProv = state.providers.find((p) => p.remaining > 0) || state.providers[0];
    if (availProv) state.selectedProviderId = availProv.id;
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

  const devInputEl = document.getElementById("deviceInput");
  const clampDevices = (nextVal) => {
    const min = Number(devInputEl.min || 1);
    const max = Number(devInputEl.max || 2);
    const val = Math.max(min, Math.min(max, Number(nextVal) || min));
    devInputEl.value = val;
  };
  document.getElementById("devDecBtn")?.addEventListener("click", () => clampDevices(Number(devInputEl.value) - 1));
  document.getElementById("devIncBtn")?.addEventListener("click", () => clampDevices(Number(devInputEl.value) + 1));
  devInputEl.addEventListener("change", () => clampDevices(devInputEl.value));

  // Modal handlers
  const modal = document.getElementById("apkModal");
  document.getElementById("btnApkModal").addEventListener("click", () => modal.classList.add("show"));
  document.getElementById("closeModalBtn").addEventListener("click", () => modal.classList.remove("show"));
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.remove("show");
  });

  loadPortal();
})();
