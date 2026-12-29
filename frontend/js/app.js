"use strict";
const $ = id => document.getElementById(id);
const form = $("input-form");
const audio = document.querySelector("audio");
let demo = false, large = false, page = 0, report = null, busy = false;
let scenarios = [], currentScenario = null, documentData = null, sourceText = "";
let selected = 0, documentPage = 0, evidenceView = "text", interfaceLanguage = "en-IN";
let savedDraft = null;
const english = {};
document.querySelectorAll("[data-i18n]").forEach(element => { english[element.dataset.i18n] = element.textContent; });
Object.assign(english, {
  in_writing: "In writing", contradicted: "Contradicted", not_found: "Not found", manual: "Check manually",
  live: "Live comparison · Sarvam AI", sample: "Fictional demo · authored verdicts", loading: "Checking every promise, its conditions, and the supporting evidence…",
  preparing: "Preparing your example…", noPromises: "No testable promises found.", supported: "promises in writing",
  scoreNote: "A count of supported promises. Review every clause before deciding.", reviewedNote: "AI comparison + second review + exact quote checks. Interpretation may still be wrong.",
  demoNote: "Authored demonstration. The app verifies that the displayed quotes exist in this fictional document.",
  exitDemo: "Exit demo", record: "● Record", reviewNeeded: "Please review the extracted text and tick the confirmation before comparing.",
  docLoading: "Reading your document and locating its text…", docNotice: "Review every amount, condition and paragraph order. English photo OCR may misread text. Editing extracted text switches evidence to text view.",
  noQuote: "No verified supporting quote. Ask the seller to show the relevant clause.", question: "Ask the seller", amountHeard: "You heard", amountWritten: "Paper says", amountDelta: "Amount difference",
  amountNote: "Difference between quoted figures only. Tax, timing and eligibility can change the amount payable. This is not a total savings estimate.",
  pageNumber: "Page", line: "Line", emptyFilter: "No promises match this filter.", errorGeneric: "Could not finish. Check your connection and try again.",
  liveRequired: "Live speech needs the server's Sarvam key, including in demo mode.", speechLoading: "Preparing speech for this promise…", noSelection: "Select a promise first.",
  nextQuestion: "See your questions →", nextSpeech: "Hear the selected promise →", uploadLimit: "Choose a document up to 8 MiB.",
  missingReview: "Text changed. Document-page highlights are disabled for this version.",
  condition: "Condition to check", sourceLanguage: "Source quotes stay in their original language.",
  loan: "The zero-fee loan", insurance: "The day-one cover", subscription: "The cancel-anytime plan",
  loanSub: "A fee, a conditional waiver and an early-exit penalty.", insuranceSub: "A waiting period and a benefit absent from the policy.", subscriptionSub: "A refund condition hidden behind a broad promise."
});
const hindi = {
  skip:"काम की जगह पर जाएँ", brandNote:"हस्ताक्षर से पहले थोड़ी स्पष्टता।", parent:"बड़े अक्षर", eyebrow:"बोले हुए वादे। लिखित सबूत।",
  headline:"छोटी लिखावट की भी अपनी बात है।", intro:"“मुफ्त” के पीछे शुल्क और “कवर” के पीछे शर्त खोजें। हस्ताक्षर करने से पहले सही सवाल पूछें।",
  start:"वादे जाँचें →", try:"काल्पनिक उदाहरण देखें →", voiceFeature:"अपनी भाषा में बोलें", evidenceFeature:"सही शर्त देखें", privacyFeature:"दस्तावेज़ सहेजे नहीं जाते",
  youHeard:"आपने सुना", onPaper:"दस्तावेज़ में", heroPromise:"“न कोई शुल्क, न कोई झंझट।”", loanTerms:"ऋण समझौता", heroFee:"प्रोसेसिंग शुल्क · ₹2,500 + कर",
  heroCondition:"ऋण जल्दी बंद करने पर भी शुल्क है।", fictional:"काल्पनिक उदाहरण। मूल दस्तावेज़ जाँचें।", examplesLabel:"ध्यान से देखें", examplesTitle:"ऐसे वादे आपने भी सुने होंगे।",
  demoDisclosure:"उदाहरणों के दस्तावेज़ काल्पनिक हैं और निष्कर्ष पहले से लिखे गए हैं। लाइव जाँच में Sarvam AI काम करता है।", workspaceLabel:"आपके दस्तावेज़ की जाँच", workspaceHeading:"आइए वादे का सबूत खोजें।", reset:"नई शुरुआत",
  spoken:"क्या कहा गया", spokenHelp:"रिकॉर्ड करें, आवाज़ अपलोड करें या वादे लिखें।", uploadAudio:"↑ WAV अपलोड करें", audioHint:"रिकॉर्डिंग 28 सेकंड तक · WAV फ़ाइल 30 सेकंड से छोटी, 6 MiB तक। रिकॉर्ड करने से पहले अनुमति लें।",
  paper:"कागज़ पर क्या है", paperHelp:"समझौता अपलोड करें या जरूरी शर्तें लिखें।", uploadDocument:"↑ PDF या दस्तावेज़ की फोटो खोलें", documentHint:"5 पेज · 8 MiB · अंग्रेज़ी फोटो का पाठ",
  textFile:".txt खोलें", clear:"मिटाएँ", reviewCheck:"मैंने निकाला हुआ पाठ जाँचा और राशि, शर्तें व पढ़ने का क्रम ठीक किया है।", back:"← पीछे", compare:"इन वादों की जाँच करें →",
  dataNote:"फ़ाइलें केवल मेमोरी में पढ़ी जाती हैं। लाइव जाँच और आवाज़ के लिए पाठ या ऑडियो Sarvam को भेजा जाता है। पहले निजी जानकारी हटाएँ।", writtenScore:"लिखित वादों की गिनती",
  show:"दिखाएँ", all:"सभी वादे", attention:"ध्यान देने वाले", edit:"लिखा हुआ दोबारा देखें", promises:"वादे", source:"मूल सबूत", evidenceTitle:"दस्तावेज़ में सही शर्त देखें।",
  textView:"निकाला हुआ पाठ", pageView:"दस्तावेज़ का पेज", previousPage:"← पिछला पेज", nextPage:"अगला पेज →", highlightNote:"रंगीन हिस्से में उद्धरण वाला पाठ है। मूल पेज और आस-पास की शर्तें जाँचें।",
  next:"अगला वादा →", takeAway:"बातचीत में ये सवाल साथ रखें", askTitle:"हस्ताक्षर से पहले पूछें।", askHelp:"जवाब लिखित में लें और समझौते के साथ रखें।", download:"↓ सवालों का कार्ड डाउनलोड करें",
  hearTitle:"अपनी भाषा में सुनें।", hearHelp:"चुना हुआ वादा और उसका सवाल सुनें। अनुवाद की राशि मूल दस्तावेज़ से मिलाएँ।", language:"सुनने की भाषा", listen:"▷ सुनें",
  methodTitle:"सबूत जिन्हें आप जाँच सकते हैं।", methodOne:"हर वादे की अलग जाँच", methodOneText:"लाइव जाँच वादे निकालती है, पूरा पाठ पढ़ती है और छूटी हुई शर्तों के लिए निष्कर्ष दोबारा जाँचती है।",
  methodTwo:"उद्धरण का मौजूद होना जरूरी है", methodTwoText:"कोड जाँचता है कि उद्धरण स्रोत में है। अपुष्ट सबूत या अर्थ को खुद जाँचने के लिए चिह्नित किया जाता है।", methodThree:"फैसला आप करते हैं", methodThreeText:"AI और पाठ पहचान में गलतियाँ हो सकती हैं। लिखित वादों की गिनती से समझौते की सुरक्षा तय नहीं होती।",
  disclaimer:"केवल जानकारी के लिए। यह कानूनी या वित्तीय सलाह नहीं है। मूल दस्तावेज़ जाँचें।", footer:"जरूरी सवालों के लिए बनाया गया।",
  in_writing:"लिखित में है", contradicted:"बात अलग है", not_found:"नहीं मिला", manual:"खुद जाँचें", live:"लाइव जाँच · Sarvam AI", sample:"काल्पनिक उदाहरण · पहले से लिखे निष्कर्ष",
  loading:"हर वादे, उसकी शर्तों और सबूत की जाँच हो रही है…", preparing:"उदाहरण तैयार हो रहा है…", noPromises:"जाँचने योग्य वादे नहीं मिले।", supported:"वादे लिखित में हैं",
  scoreNote:"लिखित समर्थन वाले वादों की गिनती। फैसला लेने से पहले हर शर्त जाँचें।", reviewedNote:"AI जाँच + दोबारा समीक्षा + सही उद्धरण की पुष्टि। अर्थ समझने में गलती फिर भी हो सकती है।",
  demoNote:"पहले से लिखा उदाहरण। ऐप जाँचता है कि उद्धरण इस काल्पनिक दस्तावेज़ में मौजूद हैं।", exitDemo:"उदाहरण बंद करें", record:"● रिकॉर्ड करें",
  reviewNeeded:"कृपया निकाले हुए पाठ को जाँचें और पुष्टि वाला बॉक्स चुनें।", docLoading:"दस्तावेज़ पढ़कर पाठ की जगह खोजी जा रही है…",
  docNotice:"हर राशि, शर्त और अनुच्छेद का क्रम जाँचें। अंग्रेज़ी फोटो का पाठ गलत पढ़ा जा सकता है। पाठ बदलने पर पेज पर रंगीन सबूत नहीं दिखेंगे।",
  noQuote:"पुष्ट उद्धरण नहीं मिला। विक्रेता से संबंधित शर्त दिखाने को कहें।", question:"विक्रेता से पूछें", amountHeard:"आपने सुना", amountWritten:"दस्तावेज़ में", amountDelta:"राशि में अंतर",
  amountNote:"यह केवल लिखी हुई राशियों का अंतर है। कर, समय और पात्रता से देय राशि बदल सकती है। यह कुल बचत का अनुमान नहीं है।", pageNumber:"पेज", line:"पंक्ति",
  emptyFilter:"इस विकल्प में कोई वादा नहीं है।", errorGeneric:"काम पूरा नहीं हुआ। कनेक्शन जाँचें और दोबारा कोशिश करें।", liveRequired:"उदाहरण में भी लाइव आवाज़ के लिए सर्वर पर Sarvam कुंजी जरूरी है।",
  speechLoading:"इस वादे की आवाज़ तैयार हो रही है…", noSelection:"पहले कोई वादा चुनें।", nextQuestion:"अपने सवाल देखें →", nextSpeech:"चुना हुआ वादा सुनें →", uploadLimit:"8 MiB तक का दस्तावेज़ चुनें।",
  missingReview:"पाठ बदला है। इस संस्करण में पेज पर सबूत चिह्नित नहीं होंगे।", condition:"जाँचने वाली शर्त", sourceLanguage:"उद्धरण मूल भाषा में रहते हैं।",
  loan:"बिना शुल्क वाला ऋण", insurance:"पहले दिन से बीमा", subscription:"कभी भी रद्द करने की सदस्यता", loanSub:"शुल्क, शर्तों वाली छूट और जल्दी बंद करने का जुर्माना।", insuranceSub:"इंतज़ार की अवधि और पॉलिसी में गायब एक लाभ।", subscriptionSub:"बड़े वादे में छिपी पैसे लौटाने की शर्त।"
};
function t(key) { return (interfaceLanguage === "hi-IN" ? hindi[key] : english[key]) || english[key] || key; }
function node(parent, tag, text, className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  parent.append(element);
  return element;
}
function count() {
  $("pc").textContent = $("pitch").value.length + " / 3,000";
  $("dc").textContent = $("paper").value.length + " / 15,000";
}
function resetAudio() {
  audio.pause(); audio.removeAttribute("src"); audio.load(); audio.hidden = true;
  $("translated").textContent = "";
}
async function request(path, body, mime) {
  const file = body instanceof File;
  const response = await fetch("/api/" + path, body ? {
    method: "POST", headers: {"Content-Type": mime || (file ? "audio/wav" : "application/json")},
    body: file ? body : JSON.stringify(body)
  } : {});
  let data;
  try { data = await response.json(); } catch { throw new Error(t("errorGeneric")); }
  if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : t("errorGeneric"));
  return data;
}
async function run(message, operation) {
  if (busy) return;
  busy = true;
  $("error").textContent = "";
  $("status").textContent = message;
  $("status").className = "busy";
  document.querySelectorAll("button,textarea,select,input").forEach(element => { element.disabled = true; });
  let focus;
  try { focus = await operation(); }
  catch (error) {
    $("error").textContent = interfaceLanguage === "hi-IN" ? "जाँच पूरी नहीं हुई। " + error.message : error.message;
    $("error").scrollIntoView({block: "center"});
  } finally {
    busy = false;
    document.querySelectorAll("button,textarea,select,input").forEach(element => { element.disabled = false; });
    $("status").textContent = ""; $("status").className = "";
    render();
    if (focus) $(focus).focus();
  }
}
function applyLanguage() {
  document.documentElement.lang = interfaceLanguage === "hi-IN" ? "hi" : "en";
  document.querySelectorAll("[data-i18n]").forEach(element => { element.textContent = t(element.dataset.i18n); });
  $("record").textContent = t("record");
  $("pitch").placeholder = interfaceLanguage === "hi-IN" ? "प्रोसेसिंग शुल्क नहीं है। ऋण कभी भी बंद कर सकते हैं…" : "There is no processing fee. You can close the loan anytime…";
  $("paper").placeholder = interfaceLanguage === "hi-IN" ? "शुल्क, अपवाद, रद्द करने के नियम और पात्रता की शर्तें शामिल करें…" : "Include fees, exclusions, cancellation rules and eligibility conditions…";
  $("language").value = interfaceLanguage === "hi-IN" ? "hi-IN" : "en-IN";
  $("document-notice").textContent = t("docNotice");
  renderExamples();
}
function renderExamples() {
  $("scenario-list").replaceChildren();
  for (const scenario of scenarios) {
    const button = node($("scenario-list"), "button", "", "scenario");
    node(button, "b", t(scenario.id));
    node(button, "p", t(scenario.id + "Sub"));
    button.onclick = () => loadScenario(scenario.id);
  }
}
function loadScenario(id) {
  return run(t("preparing"), async () => {
    if (!scenarios.length) scenarios = await request("scenarios");
    const scenario = scenarios.find(item => item.id === id) || scenarios[0];
    if (!demo) savedDraft = {pitch: $("pitch").value, paper: $("paper").value, documentData, reviewed: $("reviewed").checked};
    demo = true; currentScenario = scenario.id; documentData = null;
    const variant = interfaceLanguage === "hi-IN" ? scenario.hi : scenario.en;
    $("pitch").value = variant.pitch; $("paper").value = scenario.paper;
    report = null; page = 0; selected = 0; resetAudio();
    $("workspace").scrollIntoView({block: "start"});
    return "pitch";
  });
}
function exitDemo() {
  if (!demo) return;
  $("pitch").value = savedDraft?.pitch || ""; $("paper").value = savedDraft?.paper || "";
  documentData = savedDraft?.documentData || null;
  $("reviewed").checked = savedDraft?.reviewed || false;
  savedDraft = null; demo = false; currentScenario = null; report = null; page = 0;
  resetAudio(); render();
}
function render() {
  document.body.classList.toggle("parent", large);
  $("parent").setAttribute("aria-pressed", String(large));
  form.hidden = Boolean(report); $("results").hidden = !report;
  $("mode-label").textContent = demo ? t("sample") : t("live");
  $("demo").textContent = demo ? t("exitDemo") : t("try");
  $("left").hidden = large && page === 1; $("right").hidden = large && page === 0;
  $("paper").required = !large || page === 1;
  $("back").hidden = !large || page === 0;
  $("go").textContent = large && !page ? t("next") : t("compare");
  for (const id of ["pitch", "paper"]) $(id).readOnly = demo;
  for (const id of ["record", "upload", "upload-document", "import-text", "clear"]) $(id).hidden = demo;
  $("document-review").hidden = !documentData;
  count();
  if (!report) return;
  const total = report.findings.length;
  $("score").textContent = total ? report.written + " / " + total + " " + t("supported") : t("noPromises");
  $("score-note").textContent = (report.demo ? t("demoNote") : t("reviewedNote")) + " " + t("scoreNote");
  $("counts").replaceChildren();
  for (const verdict of ["in_writing", "contradicted", "not_found"]) {
    const count = report.findings.filter(item => !item.manual && item.verdict === verdict).length;
    const element = node($("counts"), "div", "", "count"); node(element, "b", count); node(element, "span", t(verdict));
  }
  const manualCount = report.findings.filter(item => item.manual).length;
  if (manualCount) { const element = node($("counts"), "div", "", "count"); node(element, "b", manualCount); node(element, "span", t("manual")); }
  $("card").hidden = !total || (large && page !== total);
  $("listen").hidden = !total || (large && page !== total + 1);
  document.querySelector(".investigation").hidden = !total || (large && page >= total);
  document.querySelector(".result-toolbar").hidden = large;
  $("next").hidden = !large || !total || page >= total + 1;
  $("previous-finding").hidden = !large || page === 0;
  $("parent-edit").hidden = !large;
  $("next").textContent = page === total ? t("nextSpeech") : page === total - 1 ? t("nextQuestion") : t("next");
  drawFindings(); drawEvidence();
}
function drawFindings() {
  $("rows").replaceChildren(); $("questions").replaceChildren();
  report.findings.forEach((item, index) => {
    node($("questions"), "li", item.question);
    const filter = $("filter").value;
    if (large && index !== selected) return;
    if (!large && filter === "attention" && !item.manual && item.verdict === "in_writing") return;
    if (!large && filter === "in_writing" && (item.manual || item.verdict !== "in_writing")) return;
    const button = node($("rows"), "button", "", "finding");
    button.setAttribute("aria-pressed", String(index === selected));
    node(button, "span", String(index + 1).padStart(2, "0"), "index");
    node(button, "span", item.promise, "finding-promise");
    node(button, "span", t(item.manual ? "manual" : item.verdict), "tag " + (item.manual ? "manual" : item.verdict));
    button.onclick = () => { selected = index; selectEvidencePage(); resetAudio(); render(); };
  });
  if (!$("rows").children.length) node($("rows"), "p", t("emptyFilter"), "tiny");
}
function drawEvidence() {
  const finding = report.findings[selected];
  $("finding-detail").replaceChildren(); $("source-text").replaceChildren(); $("page-canvas").replaceChildren();
  if (!finding) return;
  const detail = $("finding-detail");
  node(detail, "span", t(finding.manual ? "manual" : finding.verdict), "stamp " + (finding.manual ? "manual" : finding.verdict));
  node(detail, "p", finding.explanation, "detail-explanation");
  if (finding.difference) {
    const money = node(detail, "div", "", "money-difference");
    for (const [label, amount] of [["amountHeard", finding.spoken_amount], ["amountWritten", finding.written_amount], ["amountDelta", finding.difference]]) {
      const column = node(money, "div", t(label)); node(column, "b", "₹" + amount);
    }
    node(money, "p", t("amountNote"), "tiny");
  }
  node(detail, finding.quote ? "blockquote" : "p", finding.quote || t("noQuote"), finding.quote ? "quote" : "tiny");
  if (finding.condition) node(detail, "p", t("condition") + " · " + finding.condition, "tiny");
  node(detail, "p", t("question") + " · " + finding.question, "detail-question");
  const characters = Array.from(sourceText);
  if (finding.start !== null && finding.start !== undefined && finding.quote) {
    $("source-text").append(document.createTextNode(characters.slice(0, finding.start).join("")));
    node($("source-text"), "mark", characters.slice(finding.start, finding.end).join(""));
    $("source-text").append(document.createTextNode(characters.slice(finding.end).join("")));
  } else $("source-text").textContent = sourceText;
  const mapped = documentData && documentData.text === sourceText;
  $("view-page").hidden = !mapped;
  if (!mapped) evidenceView = "text";
  $("source-page").hidden = evidenceView !== "page";
  $("source-text").hidden = evidenceView !== "text";
  $("view-page").setAttribute("aria-pressed", String(evidenceView === "page"));
  $("view-text").setAttribute("aria-pressed", String(evidenceView === "text"));
  $("page-label").textContent = finding.line ? t("line") + " " + finding.line : "";
  if (mapped) {
    documentPage = Math.max(0, Math.min(documentPage, documentData.pages.length - 1));
    const sourcePage = documentData.pages[documentPage];
    $("page-label").textContent = t("pageNumber") + " " + sourcePage.number + " / " + documentData.pages.length;
    const image = document.createElement("img");
    image.src = "data:image/png;base64," + sourcePage.image;
    image.alt = t("pageNumber") + " " + sourcePage.number;
    $("page-canvas").append(image);
    for (const block of sourcePage.blocks) {
      if (finding.start === null || block.end <= finding.start || block.start >= finding.end) continue;
      const box = node($("page-canvas"), "div", "", "evidence-box");
      box.setAttribute("aria-hidden", "true");
      box.style.left = block.box[0] * 100 + "%"; box.style.top = block.box[1] * 100 + "%";
      box.style.width = (block.box[2] - block.box[0]) * 100 + "%"; box.style.height = (block.box[3] - block.box[1]) * 100 + "%";
    }
    $("previous-page").disabled = documentPage === 0;
    $("next-page").disabled = documentPage === documentData.pages.length - 1;
  }
}
function selectEvidencePage() {
  const finding = report?.findings[selected];
  if (!finding || finding.start === null || !documentData) return;
  const index = documentData.pages.findIndex(item => item.blocks.some(block => block.end > finding.start && block.start < finding.end));
  if (index >= 0) documentPage = index;
}
function paperChanged() {
  if (documentData) {
    $("reviewed").checked = false;
    $("document-notice").textContent = t("docNotice") + " " + t("missingReview");
  }
  count();
}
$("paper").addEventListener("input", paperChanged);
$("pitch").addEventListener("input", count);
$("ui-language").onchange = () => {
  interfaceLanguage = $("ui-language").value;
  resetAudio();
  applyLanguage();
  if (demo) loadScenario(currentScenario);
  else { report = null; page = 0; render(); }
};
$("hero-demo").onclick = () => loadScenario("loan");
$("demo").onclick = () => demo ? exitDemo() : loadScenario("loan");
$("parent").onclick = () => { large = !large; page = 0; selected = 0; resetAudio(); render(); $(report ? "score" : "pitch").focus(); };
$("back").onclick = () => { page = 0; render(); $("pitch").focus(); };
$("edit").onclick = () => { report = null; page = 0; resetAudio(); render(); $("pitch").focus(); };
$("reset").onclick = () => {
  demo = false; report = null; currentScenario = null; documentData = null; savedDraft = null; sourceText = ""; page = 0;
  $("pitch").value = $("paper").value = ""; $("reviewed").checked = false; $("error").textContent = "";
  $("rows").replaceChildren(); $("source-text").replaceChildren(); $("page-canvas").replaceChildren(); $("questions").replaceChildren();
  resetAudio(); render(); $("pitch").focus();
};
$("next").onclick = () => { page++; if (page < report.findings.length) selected = page; selectEvidencePage(); resetAudio(); render(); $(page === report.findings.length ? "download" : page > report.findings.length ? "language" : "score").focus(); };
$("filter").onchange = () => {
  selected = report.findings.findIndex(item => $("filter").value === "all" ||
    ($("filter").value === "attention" ? item.manual || item.verdict !== "in_writing" : !item.manual && item.verdict === "in_writing"));
  selectEvidencePage(); resetAudio(); render();
};
$("previous-finding").onclick = () => {
  page = Math.max(0, page - 1);
  if (page < report.findings.length) selected = page;
  selectEvidencePage(); resetAudio(); render(); $("score").focus();
};
$("parent-edit").onclick = () => $("edit").click();
$("clear").onclick = () => { $("paper").value = ""; documentData = null; render(); $("paper").focus(); };
$("upload").onclick = () => $("file").click();
$("file").onchange = () => {
  const file = $("file").files[0]; $("file").value = "";
  if (file) run(interfaceLanguage === "hi-IN" ? "आवाज़ को पाठ में बदला जा रहा है…" : "Transcribing your recording…", async () => {
    if (file.size > 6291456) throw new Error("WAV · maximum 6 MiB");
    const result = await request("transcribe", file);
    $("pitch").value = result.pitch; count(); return "pitch";
  });
};
$("upload-document").onclick = () => $("document-file").click();
$("document-file").onchange = () => {
  const file = $("document-file").files[0]; $("document-file").value = "";
  if (!file) return;
  run(t("docLoading"), async () => {
    if (file.size > 8 * 1024 * 1024) throw new Error(t("uploadLimit"));
    const type = file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg");
    const data = await request("document", file, type);
    documentData = data; $("paper").value = data.text; $("reviewed").checked = false;
    $("document-notice").textContent = t("docNotice"); documentPage = 0; evidenceView = "page";
    return "paper";
  });
};
form.onsubmit = event => {
  event.preventDefault();
  if (large && !page) { page = 1; render(); $("paper").focus(); return; }
  if (documentData && !$("reviewed").checked) { $("error").textContent = t("reviewNeeded"); $("reviewed").focus(); return; }
  run(t("loading"), async () => {
    report = await request("compare", {pitch: $("pitch").value, paper: $("paper").value, demo, scenario: currentScenario, language: interfaceLanguage});
    sourceText = $("paper").value.trim(); selected = 0; page = 0; $("filter").value = "all";
    selectEvidencePage(); resetAudio(); return "score";
  });
};
$("view-text").onclick = () => { evidenceView = "text"; drawEvidence(); };
$("view-page").onclick = () => { evidenceView = "page"; selectEvidencePage(); drawEvidence(); };
$("previous-page").onclick = () => { documentPage--; drawEvidence(); };
$("next-page").onclick = () => { documentPage++; drawEvidence(); };
$("download").onclick = () => {
  const output = document.implementation.createHTMLDocument(t("askTitle"));
  output.documentElement.lang = document.documentElement.lang;
  const meta = output.createElement("meta"); meta.setAttribute("charset", "utf-8"); output.head.append(meta);
  const style = output.createElement("style"); style.textContent = "body{font:18px/1.7 Georgia,serif;color:#183641;max-width:800px;padding:32px;margin:auto}h1{color:#a53829}li{margin:25px 0}blockquote{border-left:3px solid #a53829;padding-left:15px}small{display:block} @media print{body{padding:0}}"; output.head.append(style);
  node(output.body, "p", "Zubaan · " + (demo ? t("sample") : t("live")));
  node(output.body, "h1", t("askTitle"));
  node(output.body, "p", $("score").textContent);
  const list = node(output.body, "ol", "");
  report.findings.forEach(item => {
    const entry = node(list, "li", item.question);
    node(entry, "small", item.promise + " · " + t(item.manual ? "manual" : item.verdict));
    if (item.quote) node(entry, "blockquote", item.quote);
    node(entry, "p", item.explanation);
  });
  node(output.body, "p", t("disclaimer"));
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["<!doctype html>" + output.documentElement.outerHTML], {type:"text/html;charset=utf-8"}));
  link.download = "Zubaan-before-you-sign.html"; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 5000);
};
$("language").onchange = resetAudio;
$("play").onclick = () => run(t("speechLoading"), async () => {
  const item = report?.findings[selected];
  if (!item) throw new Error(t("noSelection"));
  resetAudio();
  const text = [item.promise, t(item.manual ? "manual" : item.verdict), item.explanation, item.question].join("\n");
  if (text.length > 1800) throw new Error(interfaceLanguage === "hi-IN" ? "यह वादा बहुत लंबा है। छोटा अंश जाँचें।" : "This promise is too long for speech. Compare a shorter passage.");
  const result = await request("speech", {text, language: $("language").value});
  $("translated").textContent = result.translation; $("translated").lang = $("language").value;
  audio.src = "data:audio/wav;base64," + result.wav; audio.hidden = false;
  await audio.play().catch(() => {}); return "play";
});
applyLanguage(); render();
request("scenarios").then(data => { scenarios = data; renderExamples(); }).catch(() => {
  $("scenario-list").textContent = interfaceLanguage === "hi-IN" ? "उदाहरण लोड नहीं हुए। दोबारा कोशिश करें।" : "Examples could not load. Use the example button to retry.";
});
