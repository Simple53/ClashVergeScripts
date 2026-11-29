/**
 * ============================================================================
 * Clash Verge Rev 全局扩展脚本 (Script.js)
 * 极简分组治理 + 底层指纹真地区识别 + AI/Gemini 防送中与防会话污染稳定版
 * ============================================================================
 * 
 * 核心特性：
 * 1. 极简 7 大策略组：彻底告别机场上百个杂乱分组，理清流量层级。
 * 2. 真实地区透视与 Emoji 校准：穿透伪造节点名，依据底层 server/SNI/path/port 识别物理落地并校正国旗。
 * 3. 垃圾与流量节点隔离：自动识别套餐到期、剩余流量、官网公告、回环测试节点并放入回收站。
 * 4. AI / Gemini / Antigravity 专精治理：
 *    - Google 全生态 + 核心 AI 服务强制绑定 AI 策略组，阻断 HK 走流污染 Google 账号地区定位。
 *    - ⚡ AI自动 采用轻量稳定的 204 测速地址，防止重型网页测速超时导致整组节点断连。
 * 5. 安全重映射与循环依赖免疫：白名单级替换旧规则目标，规避 AND 逻辑规则语法破坏与 ProxyGroup 死锁。
 */

function main(config, profileName) {
  // ==========================================================================
  // 一、用户自定义配置区（日常修改规则与偏好设置）
  // ==========================================================================
  const USER_CONFIG = {
    // 1. 真实地区国旗替换与标注开关
    replaceWithRealFlag: true,        // 是否使用识别到的真实落地地区 Emoji 替换原国旗
    annotateMismatchRegion: true,     // 当原命名地区与真实落地不一致时，是否追加 [真入口:XX] 标注

    // 2. 🤖 AI组 允许手动选择的真实落地地区及优先级（严格排除 SG/HK/MO/CN/RU 等不受支持区域）
    aiAllowedRegions: ["US", "JP", "GB", "DE", "FR", "CH", "TW", "KR", "CA", "AU"],

    // 3. ⚡ AI自动 允许自动优选的地区（涵盖所有合规解锁地区；自动排除 SG/HK/MO 及 aiBlockedKeywords 命中节点）
    aiAutoRegions: ["US", "JP", "GB", "DE", "FR", "CH", "TW", "KR", "CA", "AU"],

    // 4. 测速配置（统一使用轻量 204 端点，防止 HTTPS 测速触发 tls handshake eof 报错）
    generalTestUrl: "http://www.gstatic.com/generate_204",
    aiUnlockTestUrl: "http://www.gstatic.com/generate_204",
    testInterval: 300,
    // 任何实测解锁失败的节点（例如新加坡 SG、香港 HK 等），可将其关键词或节点名加入此处，统一踢出 AI 组并放入「🚫 非AI/受限组」
    aiBlockedKeywords: /新加坡|SG|香港|HK|澳门|MO|下载使用|0\.01倍/i,

    // 5. 失效/假节点/流量信息节点匹配关键词（统一移入「🗑️ 失效与信息」组）
    invalidNodeKeywords:
      /剩余流量|距离下次重置|套餐到期|官网|节点协议已升级|如您只有以下节点|说明旧客户端|请前往.*更新|订阅已过期|续费|重置|公告|防失联|群|频道|客服|失效|维护/i,

    // 6. 下载组节点匹配关键词与 AI 排除关键词（排除 0.01 倍率下载大流量池进入 AI 组）
    downloadNodeKeywords: /下载|0\.01倍|0\.1倍|0\.2倍|0\.5倍|低倍率|hy2|hysteria|专线|大带宽|不限速/i,
    excludeFromAIKeywords: /下载使用|0\.01倍/i,

    // 7. 局域网与个人专网直连网段 (DIRECT)
    directIpCidrs: [
      "192.168.0.0/16",
      "172.16.0.0/12",
      "10.0.0.0/8",
      "100.64.0.0/10", // CGNAT / Tailscale / 专网网段示例
    ],

    // 8. 本地直连应用进程 (DIRECT)
    directProcesses: [
      "ascp.exe",
      "RouteDesk.exe",
      "ndm.exe",
      "steam.exe",
      "WeChat.exe",
      "wemeetapp.exe",
      "QQ.exe",
      "Thunder.exe",
      "BaiduNetdisk.exe",
      "Xterminal.exe",
      "LenovoPcManagerService.exe",
    ],

    // 9. 指定走对应策略组的本地应用进程
    proxyProcesses: {
      "🤖 AI组": [
        "Antigravity.exe",
        "language_server_windows_x64.exe",
        "language_server.exe",
        "codex.exe",
        "chatgpt.exe",
        "Claude.exe",
      ],
      "📥 下载组": [],
      "🚀 节点选择": [],
    },

    // 10. 个人直连域名后缀 (DIRECT)
    directDomainSuffixes: [
      // [国内教育与政务]
      "edu.cn",
      "gov.cn",

      // [国产 AI 服务]
      "qianwen.com",
      "deepseek.com",
      "kimi.com",

      // [中文学术文献数据库]
      "cnki.net",
      "chndoi.org",
      "wanfangdata.com.cn",
      "cqvip.com",

      // [国际科研期刊与数据库（直连或校园网 CARSI/IP 认证）]
      "science.org",
      "cell.com",
      "nature.com",
      "ieee.org",
      "sciencedirect.com",
      "springer.com",
      "wiley.com",
      "webofknowledge.com",
      "clarivate.com",
      "researchgate.net",
    ],

    // 11. 强制走指定策略组的域名后缀
    proxyDomainSuffixes: {
      // Gemini / Google 全生态 / Claude / ChatGPT 统一走 🤖 AI组（防止 Google 账号定位被香港污染）
      "🤖 AI组": [
        // Google & Gemini & Antigravity 全生态
        "gemini.google.com",
        "aistudio.google.com",
        "makersuite.google.com",
        "generativelanguage.googleapis.com",
        "cloudaicompanion.googleapis.com",
        "cloudcode-pa.googleapis.com",
        "alkalicloudcode-pa.googleapis.com",
        "proactivebackend-pa.googleapis.com",
        "antigravity-unleash.goog",
        "antigravity.google",
        "deepmind.com",
        "deepmind.google",
        "googleapis.com",
        "google.com",
        "gstatic.com",
        "googleusercontent.com",
        "ggpht.com",
        "1e100.net",
        // Anthropic Claude
        "claude.ai",
        "anthropic.com",
        "claudeusercontent.com",
        "statsig.com",
        "intercom.io",
        // OpenAI ChatGPT
        "chatgpt.com",
        "openai.com",
        "oaistatic.com",
        "oaiusercontent.com",
        "auth0.com",
        "arkoselabs.com",
        // Microsoft Copilot
        "copilot.microsoft.com",
        "bing.com",
      ],
      "📥 下载组": [
        "upload.ncbi.nlm.nih.gov",
      ],
      "🚀 节点选择": [
        "github.com",
        "githubusercontent.com",
        "azure.com",
        "microsoft.com",
        "msftauth.net",
      ],
    },
  };

  // ==========================================================================
  // 二、核心处理引擎
  // ==========================================================================
  if (!config || !Array.isArray(config.proxies) || config.proxies.length === 0) {
    return config;
  }

  // 获取原订阅所有策略组名，建立安全替换集合
  const originalGroupNames = new Set(
    (config["proxy-groups"] || []).map(function (g) { return g && g.name; }).filter(Boolean)
  );

  const REGION_FLAGS = {
    US: "🇺🇸",
    JP: "🇯🇵",
    SG: "🇸🇬",
    TW: "🇹🇼",
    HK: "🇭🇰",
    MO: "🇲🇴",
    DE: "🇩🇪",
    GB: "🇬🇧",
    FR: "🇫🇷",
    CH: "🇨🇭",
    KR: "🇰🇷",
    CA: "🇨🇦",
    AU: "🇦🇺",
    OTHER: "🌐",
  };

  // 使用标准 UTF-16 代理对匹配国旗 Emoji（避免 ES6 /u 标志在嵌入式 Duktape/QuickJS 引擎兼容性报错）
  const HAS_FLAG_RE = /\uD83C[\uDDE6-\uDDFF]\uD83C[\uDDE6-\uDDFF]/;
  const REPLACE_FLAG_RE = /\uD83C[\uDDE6-\uDDFF]\uD83C[\uDDE6-\uDDFF]/g;

  // 1. 判断是否为无用或信息节点
  function isInvalidOrInfoNode(p) {
    if (!p || !p.name || !p.server || !p.port) return true;
    const srv = String(p.server).toLowerCase();
    const port = Number(p.port);

    if (
      srv === "127.0.0.1" ||
      srv === "0.0.0.0" ||
      srv === "localhost" ||
      port === 65535 ||
      port === 6666
    ) {
      return true;
    }

    if (USER_CONFIG.invalidNodeKeywords.test(p.name)) return true;

    return false;
  }

  // 2. 根据节点原名称推断表面地区
  function detectClaimedRegion(name) {
    if (/香港|HK|Hong\s?Kong/i.test(name) || name.indexOf("🇭🇰") !== -1) return "HK";
    if (/澳门|MO|Macau/i.test(name) || name.indexOf("🇲🇴") !== -1) return "MO";
    if (/台湾|台北|TW|Taiwan/i.test(name) || name.indexOf("🇹🇼") !== -1) return "TW";
    if (/日本|东京|大阪|JP|Japan/i.test(name) || name.indexOf("🇯🇵") !== -1) return "JP";
    if (/新加坡|狮城|SG|Singapore/i.test(name) || name.indexOf("🇸🇬") !== -1) return "SG";
    if (/美国|洛杉矶|圣何塞|西雅图|US|America/i.test(name) || name.indexOf("🇺🇸") !== -1) return "US";
    if (/英国|伦敦|UK|GB|Britain/i.test(name) || name.indexOf("🇬🇧") !== -1) return "GB";
    if (/法国|巴黎|FR|France/i.test(name) || name.indexOf("🇫🇷") !== -1) return "FR";
    if (/瑞士|苏黎世|CH|Swiss/i.test(name) || name.indexOf("🇨🇭") !== -1) return "CH";
    if (/德国|法兰克福|DE|Germany/i.test(name) || name.indexOf("🇩🇪") !== -1) return "DE";
    return "OTHER";
  }

  // 3. 核心指纹透视：依据底层的 Server / SNI / Path / Port 识别真实落地物理地区
  function detectRealRegion(p) {
    const srv = String(p.server || "").toLowerCase();
    const sni = String(p.servername || p.sni || "").toLowerCase();
    const wsPath = String((p["ws-opts"] && p["ws-opts"].path) || "").toLowerCase();
    const wsHost = String(
      (p["ws-opts"] && p["ws-opts"].headers && p["ws-opts"].headers.Host) || ""
    ).toLowerCase();
    const port = Number(p.port);

    const wireFingerprint = srv + " | " + sni + " | " + wsHost + " | " + wsPath;

    // 美国特征
    if (
      /\/pq\/us\d/i.test(wsPath) ||
      /(^|\.)(usa\d|us\d+p\d|us-cdn|pq\.us\d)/i.test(wireFingerprint) ||
      srv.indexOf("203.10.96.") === 0
    ) {
      return "US";
    }

    // 新加坡特征
    if (
      /\/pq\/sg\d/i.test(wsPath) ||
      /(^|\.)(sg\d+p\d|sg-cdn)/i.test(wireFingerprint) ||
      /pq\.aws6[3-7]/i.test(srv)
    ) {
      return "SG";
    }

    // 日本特征
    if (
      /\/pq\/jp\d/i.test(wsPath) ||
      /(^|\.)(ujp\d|jp\d{2}-|jp-cdn)/i.test(wireFingerprint) ||
      /pq\.aws(4[8-9]|5[0-7])/i.test(srv)
    ) {
      return "JP";
    }

    // 台湾特征
    if (/hinet\.tw\d|(^|\.)tw\d|tw-cdn/i.test(wireFingerprint)) {
      return "TW";
    }

    // 德国特征
    if (/(^|\.)de-cdn\./i.test(srv) || /germany|frankfurt/i.test(wireFingerprint)) {
      return "DE";
    }

    // 中转端口段特征示范（如果机场使用了相同中转域名但按端口分流）
    // 例：16001-16009 HK, 16011-16014 JP, 16016-16017 US
    if (srv.indexOf("relay") !== -1 || srv.indexOf("transit") !== -1) {
      if (port >= 16001 && port <= 16009) return "HK";
      if (port >= 16011 && port <= 16014) return "JP";
      if (port >= 16016 && port <= 16017) return "US";
      if (port >= 16026 && port <= 16027) return "TW";
      if (port >= 16029 && port <= 16032) return "SG";
    }

    return detectClaimedRegion(p.name);
  }

  // 4. 判定节点是否排除在 AI 组之外
  function isExcludedFromAI(p) {
    if (USER_CONFIG.excludeFromAIKeywords.test(p.name)) return true;
    if (USER_CONFIG.aiBlockedKeywords && USER_CONFIG.aiBlockedKeywords.test(p.name)) return true;
    return false;
  }

  // 5. 判定是否为下载/大流量节点
  function isDownloadNode(p, realRegion) {
    if (USER_CONFIG.downloadNodeKeywords.test(p.name)) return true;
    if (String(p.type || "").toLowerCase() === "hysteria2") return true;
    if (String(p.server || "").toLowerCase().indexOf("download") !== -1) return true;
    if (realRegion === "HK") return true; // 香港通常距离近、带宽高，适合作为下载备用
    return false;
  }

  // 6. 重命名与国旗校准
  function calibrateNodeName(oldName, realRegion, claimedRegion) {
    if (!USER_CONFIG.replaceWithRealFlag) return oldName;
    const realFlag = REGION_FLAGS[realRegion] || "🌐";
    const hasFlag = HAS_FLAG_RE.test(oldName);

    if (realRegion === claimedRegion && hasFlag) {
      return oldName;
    }

    let newName = hasFlag
      ? oldName.replace(REPLACE_FLAG_RE, realFlag)
      : realFlag + " " + oldName;

    if (
      USER_CONFIG.annotateMismatchRegion &&
      claimedRegion !== "OTHER" &&
      realRegion !== "OTHER" &&
      realRegion !== claimedRegion
    ) {
      newName = newName + " [真入口:" + realRegion + "]";
    }
    return newName;
  }

  // ==========================================================================
  // 三、节点处理与分类构建
  // ==========================================================================
  const usedNames = new Set();
  const allowedSet = new Set(USER_CONFIG.aiAllowedRegions);
  const allProxies = [];
  const validNodes = [];
  const invalidNodes = [];
  const aiNodesRaw = [];
  const aiBlockedNodes = [];
  const downloadNodes = [];

  for (let i = 0; i < config.proxies.length; i++) {
    const p = config.proxies[i];
    if (!p || !p.name) continue;

    if (isInvalidOrInfoNode(p)) {
      let invName = p.name;
      let c = 2;
      while (usedNames.has(invName)) {
        invName = p.name + " (" + c++ + ")";
      }
      usedNames.add(invName);
      p.name = invName;
      allProxies.push(p);
      invalidNodes.push(invName);
      continue;
    }

    const oldName = p.name;
    const claimedRegion = detectClaimedRegion(oldName);
    const realRegion = detectRealRegion(p);
    const calibrated = calibrateNodeName(oldName, realRegion, claimedRegion);

    let finalName = calibrated;
    let counter = 2;
    while (usedNames.has(finalName)) {
      finalName = calibrated + " (" + counter++ + ")";
    }
    usedNames.add(finalName);

    p.name = finalName;
    allProxies.push(p);
    validNodes.push(finalName);

    if (isDownloadNode(p, realRegion)) {
      downloadNodes.push(finalName);
    }

    if (isExcludedFromAI(p) || !allowedSet.has(realRegion)) {
      aiBlockedNodes.push(finalName);
    } else {
      const srv = String(p.server || "").toLowerCase();
      const isDirectDedicated = srv.indexOf("download") === -1;
      aiNodesRaw.push({ name: finalName, region: realRegion, dedicated: isDirectDedicated ? 0 : 1 });
    }
  }

  config.proxies = allProxies;

  const safeValidNodes =
    validNodes.length > 0 ? validNodes : invalidNodes.length > 0 ? invalidNodes : ["DIRECT"];

  // 排序与筛选 AI 节点池
  const priorityMap = {};
  for (let idx = 0; idx < USER_CONFIG.aiAllowedRegions.length; idx++) {
    priorityMap[USER_CONFIG.aiAllowedRegions[idx]] = idx + 1;
  }

  const sortedAINodes = aiNodesRaw
    .filter(function (item) { return allowedSet.has(item.region); })
    .sort(function (a, b) {
      const regDiff = (priorityMap[a.region] || 99) - (priorityMap[b.region] || 99);
      if (regDiff !== 0) return regDiff;
      return a.dedicated - b.dedicated;
    })
    .map(function (item) { return item.name; });

  const nonHKAINodes = aiNodesRaw
    .filter(function (i) { return i.region !== "HK"; })
    .map(function (i) { return i.name; });

  const finalAINodes =
    sortedAINodes.length > 0
      ? sortedAINodes
      : nonHKAINodes.length > 0
      ? nonHKAINodes
      : safeValidNodes;

  // ⚡ AI自动 专属优选池
  const autoRegionSet = new Set(USER_CONFIG.aiAutoRegions);
  const autoOnlyAINodes = aiNodesRaw
    .filter(function (item) { return autoRegionSet.has(item.region); })
    .sort(function (a, b) { return a.dedicated - b.dedicated; })
    .map(function (item) { return item.name; });

  const finalAutoAINodes = autoOnlyAINodes.length > 0 ? autoOnlyAINodes : finalAINodes;

  const finalDownloadNodes = downloadNodes.length > 0 ? downloadNodes : safeValidNodes;
  const finalAIBlockedNodes = aiBlockedNodes.length > 0 ? aiBlockedNodes : ["DIRECT"];
  const finalInvalidNodes = invalidNodes.length > 0 ? invalidNodes : ["DIRECT"];

  // ==========================================================================
  // 四、构建 8 大核心策略组（杜绝双向循环依赖）
  // ==========================================================================
  config["proxy-groups"] = [
    {
      name: "🚀 节点选择",
      type: "select",
      proxies: ["⚡ 自动切换", "🤖 AI组", "📥 下载组"].concat(safeValidNodes, ["DIRECT"]),
    },
    {
      name: "🤖 AI组",
      type: "select",
      proxies: ["⚡ AI自动"].concat(finalAINodes),
    },
    {
      name: "📥 下载组",
      type: "select",
      proxies: ["⚡ 下载自动"].concat(finalDownloadNodes, ["DIRECT"]),
    },
    {
      name: "⚡ 自动切换",
      type: "url-test",
      proxies: safeValidNodes,
      url: USER_CONFIG.generalTestUrl,
      interval: USER_CONFIG.testInterval,
      tolerance: 50,
    },
    {
      name: "⚡ AI自动",
      type: "url-test",
      proxies: finalAutoAINodes,
      url: USER_CONFIG.aiUnlockTestUrl,
      interval: USER_CONFIG.testInterval,
      tolerance: 80,
    },
    {
      name: "⚡ 下载自动",
      type: "url-test",
      proxies: finalDownloadNodes,
      url: USER_CONFIG.generalTestUrl,
      interval: USER_CONFIG.testInterval,
      tolerance: 50,
    },
    {
      name: "🚫 非AI/受限组",
      type: "select",
      proxies: finalAIBlockedNodes,
    },
    {
      name: "🗑️ 失效与信息",
      type: "select",
      proxies: finalInvalidNodes,
    },
  ];

  // ==========================================================================
  // 五、规则安全重映射（白名单机制，防止破坏 Mihomo 复合 AND 规则）
  // ==========================================================================
  function mapOldGroupToNew(oldGroup) {
    if (
      oldGroup === "DIRECT" ||
      oldGroup === "REJECT" ||
      oldGroup === "REJECT-DROP" ||
      oldGroup === "PASS"
    ) {
      return oldGroup;
    }
    if (/广告|拦截|Reject|AdBlock|Hijack|Ban/i.test(oldGroup)) return "REJECT";
    if (/国内|直连|Direct|China|CN/i.test(oldGroup)) return "DIRECT";
    if (/AI|OpenAI|ChatGPT|GPT|Claude|Gemini|Copilot/i.test(oldGroup)) return "🤖 AI组";
    if (/下载|Download|Steam\s*登录/i.test(oldGroup)) return "📥 下载组";
    return "🚀 节点选择";
  }

  const oldToNewGroupMap = new Map();
  originalGroupNames.forEach(function (oldName) {
    oldToNewGroupMap.set(oldName, mapOldGroupToNew(oldName));
  });

  const remappedOriginalRules = Array.isArray(config.rules)
    ? config.rules.map(function (rule) {
        if (typeof rule !== "string") return rule;
        const parts = rule.split(",");
        let targetIdx = parts.length - 1;
        if (targetIdx > 0 && parts[targetIdx].trim().toLowerCase() === "no-resolve") {
          targetIdx--;
        }
        if (targetIdx >= 0) {
          const target = parts[targetIdx].trim();
          // 仅当目标名确实存在于原策略组清单时才替换，确保 AND,((DST-PORT,443)... 不会被误伤
          if (oldToNewGroupMap.has(target)) {
            parts[targetIdx] = oldToNewGroupMap.get(target);
            return parts.join(",");
          }
        }
        return rule;
      })
    : [];

  // ==========================================================================
  // 六、注入高优先级自定义规则
  // ==========================================================================
  const customRules = [];

  // 1. 直连 CIDR
  for (let i = 0; i < USER_CONFIG.directIpCidrs.length; i++) {
    customRules.push("IP-CIDR," + USER_CONFIG.directIpCidrs[i] + ",DIRECT,no-resolve");
  }

  // 2. 本地应用进程直连
  for (let i = 0; i < USER_CONFIG.directProcesses.length; i++) {
    customRules.push("PROCESS-NAME," + USER_CONFIG.directProcesses[i] + ",DIRECT");
  }

  // 3. 本地应用进程代理
  const procGroups = Object.keys(USER_CONFIG.proxyProcesses);
  for (let i = 0; i < procGroups.length; i++) {
    const gName = procGroups[i];
    const procs = USER_CONFIG.proxyProcesses[gName];
    for (let j = 0; j < procs.length; j++) {
      customRules.push("PROCESS-NAME," + procs[j] + "," + gName);
    }
  }

  // 4. AI 核心关键词与精准域名绑定（确保 Antigravity/Gemini/Claude 优先匹配）
  customRules.push("DOMAIN,alkalimakersuite-pa.clients6.google.com,🤖 AI组");
  customRules.push("DOMAIN,proactivebackend-pa.googleapis.com,🤖 AI组");
  customRules.push("DOMAIN,cloudaicompanion.googleapis.com,🤖 AI组");
  customRules.push("DOMAIN,cloudcode-pa.googleapis.com,🤖 AI组");
  customRules.push("DOMAIN,alkalicloudcode-pa.googleapis.com,🤖 AI组");
  customRules.push("DOMAIN-KEYWORD,cloudaicompanion,🤖 AI组");
  customRules.push("DOMAIN-KEYWORD,alkalimakersuite,🤖 AI组");
  customRules.push("DOMAIN-KEYWORD,generativelanguage,🤖 AI组");
  customRules.push("DOMAIN-KEYWORD,gemini,🤖 AI组");
  customRules.push("DOMAIN-KEYWORD,anthropic,🤖 AI组");
  customRules.push("DOMAIN-KEYWORD,claude,🤖 AI组");
  customRules.push("DOMAIN-KEYWORD,openai,🤖 AI组");
  customRules.push("DOMAIN-KEYWORD,chatgpt,🤖 AI组");

  // 5. 策略组域名后缀
  const domGroups = Object.keys(USER_CONFIG.proxyDomainSuffixes);
  for (let i = 0; i < domGroups.length; i++) {
    const gName = domGroups[i];
    const domains = USER_CONFIG.proxyDomainSuffixes[gName];
    for (let j = 0; j < domains.length; j++) {
      customRules.push("DOMAIN-SUFFIX," + domains[j].replace(/^\*\./, "") + "," + gName);
    }
  }

  // 6. 直连域名后缀
  for (let i = 0; i < USER_CONFIG.directDomainSuffixes.length; i++) {
    customRules.push(
      "DOMAIN-SUFFIX," + USER_CONFIG.directDomainSuffixes[i].replace(/^\*\./, "") + ",DIRECT"
    );
  }

  // 拼接规则并返回配置
  config.rules = customRules.concat(remappedOriginalRules);

  return config;
}
