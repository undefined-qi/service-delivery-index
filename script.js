const tabs = [...document.querySelectorAll(".tab")];
const chips = [...document.querySelectorAll(".view-chip")];
const upgradeScreen = document.querySelector(".upgrade-screen");
const finishOverlay = document.querySelector(".finish-overlay");
const externalChatScreen = document.querySelector(".external-chat-screen");
const internalGroupSheet = document.querySelector(".internal-group-sheet");
const serviceDetailScreen = document.querySelector(".service-detail-screen");
const filterButton = document.querySelector(".filter-button");
const filterCount = document.querySelector(".filter-count");
const filterSheet = document.querySelector(".filter-sheet");
const filterSearchInput = document.querySelector(".filter-search-input");
const filterOptions = [...document.querySelectorAll(".filter-option")];
const filterConfirm = document.querySelector(".filter-confirm");

let statusFilter = document.querySelector(".tab.active")?.dataset.filter || "all";
let typeFilter = document.querySelector(".view-chip.active")?.dataset.type || "all";
const advancedFilters = {
  keyword: "",
  issue: new Set(),
  product: new Set(),
};

const issueAliases = {
  客户催单: ["客户催单", "已催单"],
  客户投诉: ["客户投诉", "已投诉"],
};

function hasAdvancedFilters() {
  return Boolean(
    advancedFilters.keyword ||
      advancedFilters.issue.size ||
      advancedFilters.product.size
  );
}

function getActiveFilterCount() {
  return Number(Boolean(advancedFilters.keyword)) +
    advancedFilters.issue.size +
    advancedFilters.product.size;
}

function matchesSelectedValues(cardText, selectedValues) {
  return !selectedValues.size || [...selectedValues].some((value) => cardText.includes(value));
}

function matchesIssue(cardText) {
  if (!advancedFilters.issue.size) {
    return true;
  }

  return [...advancedFilters.issue].some((value) => {
    const values = issueAliases[value] || [value];
    return values.some((item) => cardText.includes(item));
  });
}

function updateFilterButton() {
  const activeCount = getActiveFilterCount();
  const confirmText = activeCount ? `确定（${activeCount}个条件）` : "确定";

  filterCount.textContent = activeCount;
  filterCount.classList.toggle("is-hidden", !activeCount);
  filterButton.classList.toggle("has-active-filter", hasAdvancedFilters());
  filterConfirm.textContent = confirmText;
}

function refreshCards() {
  document.querySelectorAll(".task-card").forEach((card) => {
    const statusMatch = statusFilter === "all" || card.dataset.status === statusFilter;
    const typeMatch =
      typeFilter === "all" ||
      card.dataset.type === typeFilter;
    const cardText = card.textContent.replace(/\s+/g, " ").trim();
    const keywordMatch = !advancedFilters.keyword || cardText.includes(advancedFilters.keyword);
    const issueMatch = matchesIssue(cardText);
    const productMatch = matchesSelectedValues(cardText, advancedFilters.product);

    card.classList.toggle(
      "is-hidden",
      !(statusMatch && typeMatch && keywordMatch && issueMatch && productMatch)
    );
  });
}

function createAssistRow() {
  const assistRow = document.createElement("div");
  assistRow.className = "assist-row";
  assistRow.innerHTML = `
    <span class="avatar"></span>
    <strong>18236982...</strong>
    <span>正在协助客户处理中</span>
  `;
  return assistRow;
}

function createExceptionRow() {
  const exceptionRow = document.createElement("div");
  exceptionRow.className = "exception-row";
  exceptionRow.innerHTML = `
    <span class="exception-label">异常指标：</span>
    <span class="pill red">长尾问题</span>
    <span class="pill orange">已催单</span>
    <span class="pill red">已投诉</span>
  `;
  return exceptionRow;
}

function openServiceDetail(card, overrides = {}) {
  const panel = card.querySelector(".info-panel");
  const values = panel
    ? [...panel.querySelectorAll("div")].reduce((result, item) => {
        const key = item.querySelector("dt")?.textContent.replace("：", "").trim();
        const value = item.querySelector("dd")?.textContent.trim();
        if (key && value) {
          result[key] = value;
        }
        return result;
      }, {})
    : {};
  const title = card.querySelector(".title-area h2")?.textContent.trim() || "深信服产业教育中心";
  const type = card.querySelector(".type-tag")?.textContent.split("·")[1]?.trim() || "故障处理";
  const time = card.querySelector(".time-meta strong")?.textContent.trim() || "2026-05-20 15:56:05";
  const stage = card.dataset.status === "processing" ? "处理中" : "待受理";

  serviceDetailScreen.querySelector("[data-detail-title]").textContent = title;
  serviceDetailScreen.querySelector("[data-detail-no]").textContent = overrides.no || values["单号"] || "T2026052000794";
  serviceDetailScreen.querySelector("[data-detail-time]").textContent = time.length <= 10 ? `${time} 15:56:05` : time;
  serviceDetailScreen.querySelector("[data-detail-contact]").textContent = values["联系人"] || "张雨祺";
  serviceDetailScreen.querySelector("[data-detail-type]").textContent = overrides.type || type;
  serviceDetailScreen.querySelector("[data-detail-stage]").textContent = stage;
  serviceDetailScreen.querySelector("[data-detail-product]").textContent = values["产品"] || "下一代防火墙AF";
  serviceDetailScreen.classList.remove("is-hidden");
}

function bindGeneratedActions(root) {
  root.querySelectorAll(".action-upgrade").forEach((button) => {
    button.addEventListener("click", () => {
      upgradeScreen.classList.remove("is-hidden");
    });
  });

  root.querySelectorAll(".action-finish").forEach((button) => {
    button.addEventListener("click", () => {
      finishOverlay.classList.remove("is-hidden");
    });
  });

  root.querySelectorAll(".action-external-group").forEach((button) => {
    button.addEventListener("click", () => {
      externalChatScreen.classList.remove("internal-mode");
      externalChatScreen.classList.remove("is-hidden");
    });
  });

  root.querySelectorAll(".action-internal-group").forEach((button) => {
    button.addEventListener("click", () => {
      internalGroupSheet.classList.toggle("has-groups", button.dataset.groups === "available");
      internalGroupSheet.classList.remove("is-hidden");
    });
  });

  root.querySelectorAll(".chat-actions a, .single-action a").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const card = link.closest(".task-card");
      if (card) {
        openServiceDetail(card, { no: link.textContent.trim(), type: "故障处理" });
      }
    });
  });
}

function acceptWorkorder(card) {
  card.dataset.status = "processing";
  card.querySelector(".single-action")?.remove();

  if (!card.querySelector(".assist-row")) {
    card.appendChild(createAssistRow());
  }

  const actions = document.createElement("footer");
  actions.className = "card-actions work-actions";
  actions.innerHTML = `
    <span class="link-icon"></span>
    <button class="group-btn action-internal-group" data-groups="available">内群</button>
    <button class="group-btn action-external-group">外群</button>
    <button class="outline-btn action-upgrade">服务升级</button>
    <button class="outline-btn action-finish">服务完结</button>
  `;
  card.appendChild(actions);
  bindGeneratedActions(actions);
}

function acceptChat(card) {
  card.dataset.status = "processing";
  card.querySelector(".single-action")?.remove();

  if (!card.querySelector(".assist-row")) {
    card.appendChild(createAssistRow());
  }

  const actions = document.createElement("footer");
  actions.className = "card-actions chat-actions";
  actions.innerHTML = `
    <span class="link-icon"></span>
    <a href="#">T2026829304928</a>
    <span class="workorder-placeholder"></span>
    <button class="outline-btn action-external-group">进入会话</button>
  `;
  card.appendChild(actions);
  bindGeneratedActions(actions);
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    statusFilter = tab.dataset.filter;
    refreshCards();
  });
});

chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    chips.forEach((item) => item.classList.remove("active"));
    chip.classList.add("active");
    typeFilter = chip.dataset.type;
    refreshCards();
  });
});

filterButton.addEventListener("click", () => {
  filterSheet.classList.remove("is-hidden");
  filterSearchInput.focus();
});

document.querySelectorAll(".filter-close, .filter-mask").forEach((button) => {
  button.addEventListener("click", () => {
    filterSheet.classList.add("is-hidden");
  });
});

filterSearchInput.addEventListener("input", () => {
  advancedFilters.keyword = filterSearchInput.value.trim();
  updateFilterButton();
});

filterOptions.forEach((option) => {
  option.addEventListener("click", () => {
    const filterSet = advancedFilters[option.dataset.filterGroup];
    const value = option.dataset.filterValue;

    if (filterSet.has(value)) {
      filterSet.delete(value);
      option.classList.remove("active");
    } else {
      filterSet.add(value);
      option.classList.add("active");
    }

    updateFilterButton();
  });
});

document.querySelector(".filter-reset").addEventListener("click", () => {
  advancedFilters.keyword = "";
  advancedFilters.issue.clear();
  advancedFilters.product.clear();
  filterSearchInput.value = "";
  filterOptions.forEach((option) => option.classList.remove("active"));
  updateFilterButton();
  refreshCards();
});

filterConfirm.addEventListener("click", () => {
  advancedFilters.keyword = filterSearchInput.value.trim();
  updateFilterButton();
  refreshCards();
  filterSheet.classList.add("is-hidden");
});

refreshCards();
updateFilterButton();

document.querySelectorAll(".accept-btn, .dispatch-btn").forEach((button) => {
  button.addEventListener("click", () => {
    const card = button.closest(".task-card");

    if (!card) {
      return;
    }

    if (card.dataset.type === "chat") {
      acceptChat(card);
    } else {
      acceptWorkorder(card);
    }

    refreshCards();
  });
});

document.querySelectorAll(".action-upgrade").forEach((button) => {
  button.addEventListener("click", () => {
    upgradeScreen.classList.remove("is-hidden");
  });
});

document.querySelectorAll(".action-finish").forEach((button) => {
  button.addEventListener("click", () => {
    finishOverlay.classList.remove("is-hidden");
  });
});

document.querySelectorAll(".modal-back, .upgrade-confirm").forEach((button) => {
  button.addEventListener("click", () => {
    upgradeScreen.classList.add("is-hidden");
  });
});

document.querySelectorAll(".dialog-cancel, .dialog-confirm").forEach((button) => {
  button.addEventListener("click", () => {
    finishOverlay.classList.add("is-hidden");
  });
});

document.querySelectorAll(".action-external-group").forEach((button) => {
  button.addEventListener("click", () => {
    externalChatScreen.classList.remove("internal-mode");
    externalChatScreen.classList.remove("is-hidden");
  });
});

document.querySelector(".external-chat-back").addEventListener("click", () => {
  externalChatScreen.classList.add("is-hidden");
});

document.querySelectorAll(".action-internal-group").forEach((button) => {
  button.addEventListener("click", () => {
    internalGroupSheet.classList.toggle("has-groups", button.dataset.groups === "available");
    internalGroupSheet.classList.remove("is-hidden");
  });
});

document.querySelectorAll(".internal-sheet-close, .internal-sheet-mask").forEach((button) => {
  button.addEventListener("click", () => {
    internalGroupSheet.classList.add("is-hidden");
  });
});

document.querySelector(".internal-group-item").addEventListener("click", () => {
  internalGroupSheet.classList.add("is-hidden");
  externalChatScreen.classList.add("internal-mode");
  externalChatScreen.classList.remove("is-hidden");
});

document.querySelectorAll(".workorder-card .info-panel").forEach((panel) => {
  panel.addEventListener("click", () => {
    const card = panel.closest(".task-card");

    if (!card) {
      return;
    }

    openServiceDetail(card);
  });
});

document.querySelectorAll(".chat-actions a, .single-action a").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const card = link.closest(".task-card");
    if (card) {
      openServiceDetail(card, { no: link.textContent.trim(), type: "故障处理" });
    }
  });
});

document.querySelector(".service-detail-back").addEventListener("click", () => {
  serviceDetailScreen.classList.add("is-hidden");
});
