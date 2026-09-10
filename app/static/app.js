const appState = {
  payload: null,
  activeView: "overview",
  busy: false,
  evidenceById: new Map(),
  decisions: new Map(),
  lang: "en",
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

/* ============================================================
   TRANSLATION LAYER
   Covers every piece of app-generated UI chrome: labels, buttons,
   statuses, toasts, empty states, audit-log phrasing, etc.
   Does NOT translate content that comes from the user's actual
   documents/records — document names, categories inferred from
   files, equipment tags, SOP/drawing numbers, finding titles &
   observations, artifact descriptions, and backend privacy notes
   are technical/source content and are shown exactly as provided.
   The "SovereignOps" wordmark is never translated.
   ============================================================ */

const LANG_STRINGS = {
  en: {
    "brand-tagline": "INSPECTION &amp; MAINTENANCE",
    "sidebar-plant-unit": "PLANT / UNIT",
    "sidebar-department": "Mechanical Maintenance",
    "nav-group-work": "WORK",
    "nav-group-system": "SYSTEM",
    "nav-home": "Home",
    "nav-documents": "Documents",
    "nav-reports": "Reports",
    "nav-privacy": "Privacy &amp; Security",
    "security-your-data": "YOUR DATA STAYS HERE",
    "security-checking": "Checking",
    "security-locked-down": "Network locked down",
    "operator-role": "Maintenance · L2",
    "operator-menu-aria": "Operator menu",
    "breadcrumb-viewing": "Viewing",
    "network-pill-label": "sent to the internet",
    "refresh-aria": "Refresh status",
    "reset-button": "Start over",
    "reset-confirm": "Start over? This clears your records, results and downloaded files.",
    "kicker-get-started": "GET STARTED",
    "hero-title": "Inspection &amp; Maintenance Assistant",
    "hero-sub": "Verify technical findings using your existing reports, SOPs, drawings and sensor data.",
    "status-label": "STATUS",
    "status-ready-to-start": "Ready to start",
    "what-happened-prefix": "What happened",
    "not-started": "not started",
    "kicker-what-to-do": "WHAT WOULD YOU LIKE TO DO?",
    "action-start-title": "Start New Inspection",
    "action-start-desc": "Upload inspection records and supporting documents.",
    "action-verify-title": "Verify Existing Finding",
    "action-verify-desc": "Check whether a maintenance recommendation is supported by evidence.",
    "action-report-title": "Generate Approval Report",
    "action-report-desc": "Prepare an evidence-backed report for review.",
    "kicker-my-work": "MY WORK",
    "pending-actions-title": "Pending Actions",
    "step1-title": "Upload records",
    "step1-sub": "Try the samples or upload your own",
    "step2-title": "Start verification",
    "step2-sub": "The system checks everything for you",
    "step3-title": "Review &amp; approve",
    "step3-sub": "Confirm findings and download the report",
    "kicker-guided-workflow": "GUIDED WORKFLOW",
    "classification-internal": "INTERNAL",
    "mission-title": "Inspection → approval",
    "mission-desc": "Correlate field evidence, governing SOP and condition data for pump P-101A.",
    "workflow-step1": "Read documents",
    "workflow-step2": "Verify evidence",
    "workflow-step3": "Verify technical data",
    "workflow-step4": "Generate report",
    "load-demo-button": "Try with sample documents",
    "load-demo-loading": "Reading documents…",
    "start-verification-button": "Start Verification",
    "actions-hint-empty": "Start with the sample documents below, or upload your own records on the Documents page.",
    "actions-hint-ready": "Records are ready. Click \"Start Verification\" to check them against evidence.",
    "actions-hint-done": "Verification complete — see the results below, or run it again anytime.",
    "progress-note": "Every step is recorded automatically, so you can check it later",
    "progress-phase-1": "Reading inspection records",
    "progress-phase-2": "Verifying evidence",
    "progress-phase-3": "Checking SOP references",
    "progress-phase-4": "Verifying technical data",
    "progress-phase-5": "Preparing report",
    "progress-phase-6": "Recording audit entry",
    "kicker-privacy-proof": "PRIVACY PROOF",
    "live-label": "LIVE",
    "proof-lede": "Your documents stay on this computer.",
    "proof-number-label": "requests sent<br />to the internet",
    "proof-setting": "Setting",
    "proof-outside-lookups": "Outside lookups",
    "proof-what-happened": "What happened",
    "privacy-report-link": "View Privacy &amp; Security Report",
    "stat-evidence-label": "Pieces of evidence",
    "stat-evidence-note": "found on this computer",
    "stat-automated-label": "Automated Checks",
    "stat-automated-note": "each explainable, one job",
    "stat-verified-label": "Verified Findings",
    "stat-verified-note": "linked to a document",
    "stat-approval-label": "Approval Required",
    "stat-approval-value": "ALWAYS ON",
    "stat-approval-note": "officer decision needed",
    "kicker-your-results": "YOUR RESULTS",
    "results-heading": "Verified Findings",
    "chip-done": "✓ Done",
    "results-note": "System Verification → Evidence Confirmed → <b>Officer Review</b> → Approval → Final Report. Each finding below needs your decision before the report is final.",
    "automated-checks-used": "AUTOMATED CHECKS USED",
    "route-count-label": "3 tasks",
    "steps-history": "WHAT HAPPENED, STEP BY STEP",
    "kicker-files-local": "YOUR FILES STAY LOCAL",
    "upload-records-title": "Upload Inspection Records",
    "upload-records-desc": "Add the documents used to verify this inspection. Every extracted detail keeps its source, page and location, so you can always check where it came from.",
    "upload-button-label": "＋ Upload Inspection Records",
    "cat-inspection-report": "Inspection Report",
    "cat-maintenance-history": "Maintenance History",
    "cat-sop": "SOP / O&amp;M Manual",
    "cat-drawing": "Equipment Drawing",
    "cat-sensor": "Sensor / CSV Data",
    "cat-photos": "Inspection Photographs",
    "cat-failure-report": "Previous Failure Report",
    "cat-vendor-report": "Vendor Report",
    "evidence-panel-label": "EVIDENCE FROM YOUR LATEST CHECK",
    "kicker-your-files": "YOUR FILES",
    "reports-title": "Inspection Reports",
    "reports-desc": "Each report shows exactly which evidence, SOP references and technical calculations it's based on, along with the officer decision on every finding.",
    "kicker-privacy-security": "PRIVACY &amp; SECURITY",
    "privacy-title": "Privacy &amp; Security",
    "privacy-desc": "Confidential inspection documents remain local. See exactly what data left this computer (nothing) and how we can prove it.",
    "governance-checking": "Checking",
    "governance-locked": "Locked down",
    "kicker-network-activity": "NETWORK ACTIVITY",
    "ring-sent-label": "SENT TO THE INTERNET",
    "nothing-sent-heading": "Nothing has been sent to the internet",
    "privacy-fact-1": "Internet requests",
    "privacy-fact-2": "External document uploads",
    "privacy-fact-3": "External AI APIs used",
    "privacy-fact-4": "Documents leaving this system",
    "kicker-protecting-data": "WHAT'S PROTECTING YOUR DATA",
    "control-1-title": "Verification runs on this computer only",
    "control-1-desc": "Your inspection records are never sent to an outside AI service",
    "control-2-title": "Temporary files are deleted automatically",
    "control-2-desc": "Nothing is left behind after each run",
    "control-3-title": "Every report can be checked",
    "control-3-desc": "Each file includes proof of exactly how it was created",
    "control-4-locked": "Network is fully locked down",
    "control-4-pending": "Network-level proof needs the full setup",
    "control-4-desc": "This extra layer is part of the full deployment, not this quick demo",
    "kicker-audit-log": "AUDIT LOG — WHAT HAPPENED (CAN'T BE FAKED)",
    "dialog-kicker": "WHERE THIS CAME FROM",
    "dialog-close-aria": "Close",
    "bbox-highlighted": "Highlighted area",
    "open-original-doc": "Open the original document",
    "policy-app-guard": "App checks itself",
    "policy-gateway-blocked": "Blocked at the network gateway",
    "policy-os-blocked": "Blocked by the operating system",
    "ledger-verified": "Verified",
    "ledger-broken": "Broken",
    "route-ready": "ready",
    "route-backup": "backup mode",
    "event-bundle-loaded": "Sample documents loaded",
    "event-document-ingested": "Document added",
    "event-run-started": "Verification started",
    "event-route-selected": "Automated check assigned",
    "event-tool-completed": "Technical data verified",
    "event-findings-verified": "Findings reviewed",
    "event-artifact-created": "Report generated",
    "audit-col-num": "#",
    "audit-col-time": "Time",
    "audit-col-what": "What happened",
    "audit-col-proof": "Proof code",
    "audit-empty-title": "No activity yet",
    "audit-empty-note": "Every action will be recorded here automatically.",
    "docs-empty-title": "No inspection records yet",
    "docs-empty-note": "Try the sample documents, or upload your own records to get started.",
    "reports-empty-title": "No reports yet",
    "reports-empty-note": "Start a verification on the Home page to generate your first report.",
    "download-verified-file": "Download verified file",
    "confidence-word": "confidence",
    "page-word": "Page",
    "item-singular": "item",
    "item-plural": "items",
    "record-singular": "record",
    "record-plural": "records",
    "finding-singular": "finding",
    "finding-plural": "findings",
    "file-singular": "file",
    "file-plural": "files",
    "report-file-singular": "report file",
    "report-file-plural": "report files",
    "severity-critical": "CRITICAL",
    "severity-high": "HIGH",
    "severity-medium": "MEDIUM",
    "severity-low": "LOW",
    "system-assessment-label": "System Assessment",
    "evidence-label": "Evidence",
    "officer-decision-label": "Officer Decision",
    "decision-accept-btn": "Accept",
    "decision-reject-btn": "Reject",
    "decision-review-btn": "Send for Review",
    "decision-remarks-label": "Remarks",
    "decision-remarks-placeholder": "Optional notes for the record",
    "decision-change": "Change decision",
    "decision-accepted": "Accepted",
    "decision-rejected": "Rejected",
    "decision-review-sent": "Sent for Review",
    "decision-by": "by",
    "pct-confidence": "{n}% confidence",
    "duration-summary": "{s} s · {n} bounded steps",
    "pending-none-title": "No inspection records added",
    "pending-none-note": "Upload your inspection records or load the sample set to begin.",
    "pending-none-cta": "Add Records",
    "pending-awaiting-title": "{n} {records} awaiting verification",
    "pending-awaiting-note": "Covers {equipment}. Start verification to check evidence and technical data.",
    "pending-awaiting-cta": "Start Verification",
    "pending-review-title": "{n} {findings} awaiting officer review",
    "pending-review-note": "Evidence has been verified. A decision is needed on each finding before the report is final.",
    "pending-review-cta": "Review Findings",
    "pending-clarify-title": "{n} {findings} sent for further review",
    "pending-clarify-note": "Flagged by the reviewing officer for additional input.",
    "pending-clarify-cta": "View",
    "pending-complete-title": "Verification complete — all findings accepted",
    "pending-complete-rejected-title": "Verification complete — some findings rejected",
    "pending-complete-note": "The evidence-backed report is ready for download.",
    "pending-complete-cta": "View Report",
    "pending-approval-note": "Generate the report to close out this inspection.",
    "pending-approval-cta": "Generate Report",
    "status-action-required": "Action Required",
    "status-under-review": "Under Review",
    "status-needs-clarification": "Needs Clarification",
    "status-awaiting-approval": "Awaiting Approval",
    "status-completed": "Completed",
    "toast-demo-loaded": "5 sample documents loaded — everything stays on this computer.",
    "toast-upload": "{n} {files} uploaded and processed.",
    "toast-run-complete": "Verification complete. Found {n} {findings} with supporting evidence and generated {m} {reportFiles}.",
    "toast-reset": "Started over — all data cleared.",
    "toast-decision-accept": "Finding accepted and recorded on this device.",
    "toast-decision-reject": "Finding rejected and recorded on this device.",
    "toast-decision-review": "Finding sent for review and recorded on this device.",
    "lang-toggle": "हिंदी",
  },
  hi: {
    "brand-tagline": "निरीक्षण एवं रखरखाव",
    "sidebar-plant-unit": "प्लांट / यूनिट",
    "sidebar-department": "मैकेनिकल मेंटेनेंस",
    "nav-group-work": "कार्य",
    "nav-group-system": "सिस्टम",
    "nav-home": "होम",
    "nav-documents": "दस्तावेज़",
    "nav-reports": "रिपोर्ट",
    "nav-privacy": "गोपनीयता एवं सुरक्षा",
    "security-your-data": "आपका डेटा यहीं रहता है",
    "security-checking": "जाँच जारी",
    "security-locked-down": "नेटवर्क पूरी तरह सुरक्षित",
    "operator-role": "मेंटेनेंस · L2",
    "operator-menu-aria": "ऑपरेटर मेनू",
    "breadcrumb-viewing": "देख रहे हैं",
    "network-pill-label": "इंटरनेट पर भेजे गए",
    "refresh-aria": "स्थिति ताज़ा करें",
    "reset-button": "फिर से शुरू करें",
    "reset-confirm": "फिर से शुरू करें? इससे आपके रिकॉर्ड, परिणाम और डाउनलोड की गई फ़ाइलें हट जाएँगी।",
    "kicker-get-started": "शुरू करें",
    "hero-title": "निरीक्षण एवं रखरखाव सहायक",
    "hero-sub": "अपनी मौजूदा रिपोर्ट, SOP, ड्रॉइंग और सेंसर डेटा के आधार पर तकनीकी निष्कर्षों की पुष्टि करें।",
    "status-label": "स्थिति",
    "status-ready-to-start": "शुरू करने के लिए तैयार",
    "what-happened-prefix": "क्या हुआ",
    "not-started": "अभी शुरू नहीं हुआ",
    "kicker-what-to-do": "आप क्या करना चाहेंगे?",
    "action-start-title": "नया निरीक्षण शुरू करें",
    "action-start-desc": "निरीक्षण रिकॉर्ड और सहायक दस्तावेज़ अपलोड करें।",
    "action-verify-title": "मौजूदा निष्कर्ष सत्यापित करें",
    "action-verify-desc": "जाँचें कि क्या रखरखाव सिफ़ारिश साक्ष्य द्वारा समर्थित है।",
    "action-report-title": "अनुमोदन रिपोर्ट तैयार करें",
    "action-report-desc": "समीक्षा के लिए साक्ष्य-आधारित रिपोर्ट तैयार करें।",
    "kicker-my-work": "मेरा कार्य",
    "pending-actions-title": "लंबित कार्य",
    "step1-title": "रिकॉर्ड अपलोड करें",
    "step1-sub": "नमूने आज़माएँ या अपने दस्तावेज़ अपलोड करें",
    "step2-title": "सत्यापन शुरू करें",
    "step2-sub": "सिस्टम आपके लिए सब कुछ जाँचता है",
    "step3-title": "समीक्षा करें एवं अनुमोदित करें",
    "step3-sub": "निष्कर्षों की पुष्टि करें और रिपोर्ट डाउनलोड करें",
    "kicker-guided-workflow": "निर्देशित वर्कफ़्लो",
    "classification-internal": "आंतरिक",
    "mission-title": "निरीक्षण → अनुमोदन",
    "mission-desc": "पंप P-101A के लिए फ़ील्ड साक्ष्य, नियामक SOP और स्थिति डेटा का मिलान करें।",
    "workflow-step1": "दस्तावेज़ पढ़ें",
    "workflow-step2": "साक्ष्य सत्यापित करें",
    "workflow-step3": "तकनीकी डेटा सत्यापित करें",
    "workflow-step4": "रिपोर्ट तैयार करें",
    "load-demo-button": "नमूना दस्तावेज़ों के साथ आज़माएँ",
    "load-demo-loading": "दस्तावेज़ पढ़े जा रहे हैं…",
    "start-verification-button": "सत्यापन शुरू करें",
    "actions-hint-empty": "नीचे दिए गए नमूना दस्तावेज़ों से शुरू करें, या दस्तावेज़ पृष्ठ पर अपने रिकॉर्ड अपलोड करें।",
    "actions-hint-ready": "रिकॉर्ड तैयार हैं। साक्ष्य के आधार पर जाँचने के लिए \"सत्यापन शुरू करें\" पर क्लिक करें।",
    "actions-hint-done": "सत्यापन पूर्ण — नीचे परिणाम देखें, या इसे दोबारा कभी भी चलाएँ।",
    "progress-note": "हर चरण स्वतः दर्ज किया जाता है, ताकि आप बाद में जाँच सकें",
    "progress-phase-1": "निरीक्षण रिकॉर्ड पढ़े जा रहे हैं",
    "progress-phase-2": "साक्ष्य सत्यापित किया जा रहा है",
    "progress-phase-3": "SOP संदर्भ जाँचे जा रहे हैं",
    "progress-phase-4": "तकनीकी डेटा सत्यापित किया जा रहा है",
    "progress-phase-5": "रिपोर्ट तैयार की जा रही है",
    "progress-phase-6": "ऑडिट प्रविष्टि दर्ज की जा रही है",
    "kicker-privacy-proof": "गोपनीयता प्रमाण",
    "live-label": "लाइव",
    "proof-lede": "आपके दस्तावेज़ इसी कंप्यूटर पर रहते हैं।",
    "proof-number-label": "अनुरोध इंटरनेट पर<br />भेजे गए",
    "proof-setting": "सेटिंग",
    "proof-outside-lookups": "बाहरी लुकअप",
    "proof-what-happened": "क्या हुआ",
    "privacy-report-link": "गोपनीयता एवं सुरक्षा रिपोर्ट देखें",
    "stat-evidence-label": "साक्ष्य की मात्रा",
    "stat-evidence-note": "इसी कंप्यूटर पर मिला",
    "stat-automated-label": "स्वचालित जाँच",
    "stat-automated-note": "प्रत्येक व्याख्या योग्य, एक कार्य",
    "stat-verified-label": "सत्यापित निष्कर्ष",
    "stat-verified-note": "किसी दस्तावेज़ से जुड़ा",
    "stat-approval-label": "अनुमोदन आवश्यक",
    "stat-approval-value": "हमेशा चालू",
    "stat-approval-note": "अधिकारी का निर्णय आवश्यक",
    "kicker-your-results": "आपके परिणाम",
    "results-heading": "सत्यापित निष्कर्ष",
    "chip-done": "✓ पूर्ण",
    "results-note": "सिस्टम सत्यापन → साक्ष्य की पुष्टि → <b>अधिकारी समीक्षा</b> → अनुमोदन → अंतिम रिपोर्ट। नीचे प्रत्येक निष्कर्ष पर रिपोर्ट अंतिम होने से पहले आपके निर्णय की आवश्यकता है।",
    "automated-checks-used": "उपयोग की गई स्वचालित जाँच",
    "route-count-label": "3 कार्य",
    "steps-history": "क्या हुआ, चरण दर चरण",
    "kicker-files-local": "आपकी फ़ाइलें स्थानीय रहती हैं",
    "upload-records-title": "निरीक्षण रिकॉर्ड अपलोड करें",
    "upload-records-desc": "इस निरीक्षण को सत्यापित करने के लिए उपयोग किए गए दस्तावेज़ जोड़ें। हर निकाला गया विवरण अपने स्रोत, पृष्ठ और स्थान को बनाए रखता है, ताकि आप हमेशा जाँच सकें कि यह कहाँ से आया।",
    "upload-button-label": "＋ निरीक्षण रिकॉर्ड अपलोड करें",
    "cat-inspection-report": "निरीक्षण रिपोर्ट",
    "cat-maintenance-history": "रखरखाव इतिहास",
    "cat-sop": "SOP / O&amp;M मैनुअल",
    "cat-drawing": "उपकरण ड्रॉइंग",
    "cat-sensor": "सेंसर / CSV डेटा",
    "cat-photos": "निरीक्षण फ़ोटोग्राफ़",
    "cat-failure-report": "पूर्व विफलता रिपोर्ट",
    "cat-vendor-report": "विक्रेता रिपोर्ट",
    "evidence-panel-label": "आपकी नवीनतम जाँच से साक्ष्य",
    "kicker-your-files": "आपकी फ़ाइलें",
    "reports-title": "निरीक्षण रिपोर्ट",
    "reports-desc": "प्रत्येक रिपोर्ट यह स्पष्ट रूप से दिखाती है कि यह किस साक्ष्य, SOP संदर्भ और तकनीकी गणना पर आधारित है, साथ ही हर निष्कर्ष पर अधिकारी का निर्णय भी।",
    "kicker-privacy-security": "गोपनीयता एवं सुरक्षा",
    "privacy-title": "गोपनीयता एवं सुरक्षा",
    "privacy-desc": "गोपनीय निरीक्षण दस्तावेज़ स्थानीय ही रहते हैं। देखें कि इस कंप्यूटर से कौन-सा डेटा बाहर गया (कुछ भी नहीं) और हम इसे कैसे साबित कर सकते हैं।",
    "governance-checking": "जाँच जारी",
    "governance-locked": "पूरी तरह सुरक्षित",
    "kicker-network-activity": "नेटवर्क गतिविधि",
    "ring-sent-label": "इंटरनेट पर भेजा गया",
    "nothing-sent-heading": "इंटरनेट पर कुछ भी नहीं भेजा गया",
    "privacy-fact-1": "इंटरनेट अनुरोध",
    "privacy-fact-2": "बाहरी दस्तावेज़ अपलोड",
    "privacy-fact-3": "उपयोग की गई बाहरी AI API",
    "privacy-fact-4": "इस सिस्टम से बाहर गए दस्तावेज़",
    "kicker-protecting-data": "आपके डेटा की सुरक्षा कैसे होती है",
    "control-1-title": "सत्यापन केवल इसी कंप्यूटर पर चलता है",
    "control-1-desc": "आपके निरीक्षण रिकॉर्ड कभी भी किसी बाहरी AI सेवा को नहीं भेजे जाते",
    "control-2-title": "अस्थायी फ़ाइलें स्वतः हटा दी जाती हैं",
    "control-2-desc": "हर रन के बाद कुछ भी शेष नहीं रहता",
    "control-3-title": "हर रिपोर्ट की जाँच की जा सकती है",
    "control-3-desc": "हर फ़ाइल में यह प्रमाण होता है कि इसे ठीक कैसे बनाया गया",
    "control-4-locked": "नेटवर्क पूरी तरह सुरक्षित है",
    "control-4-pending": "नेटवर्क-स्तरीय प्रमाण के लिए पूर्ण सेटअप आवश्यक है",
    "control-4-desc": "यह अतिरिक्त परत पूर्ण परिनियोजन का हिस्सा है, इस त्वरित डेमो का नहीं",
    "kicker-audit-log": "ऑडिट लॉग — क्या हुआ (नकली नहीं हो सकता)",
    "dialog-kicker": "यह कहाँ से आया",
    "dialog-close-aria": "बंद करें",
    "bbox-highlighted": "हाइलाइट किया गया क्षेत्र",
    "open-original-doc": "मूल दस्तावेज़ खोलें",
    "policy-app-guard": "ऐप स्वयं जाँचता है",
    "policy-gateway-blocked": "नेटवर्क गेटवे पर अवरुद्ध",
    "policy-os-blocked": "ऑपरेटिंग सिस्टम द्वारा अवरुद्ध",
    "ledger-verified": "सत्यापित",
    "ledger-broken": "टूटा हुआ",
    "route-ready": "तैयार",
    "route-backup": "बैकअप मोड",
    "event-bundle-loaded": "नमूना दस्तावेज़ लोड किए गए",
    "event-document-ingested": "दस्तावेज़ जोड़ा गया",
    "event-run-started": "सत्यापन शुरू हुआ",
    "event-route-selected": "स्वचालित जाँच सौंपी गई",
    "event-tool-completed": "तकनीकी डेटा सत्यापित हुआ",
    "event-findings-verified": "निष्कर्षों की समीक्षा हुई",
    "event-artifact-created": "रिपोर्ट तैयार हुई",
    "audit-col-num": "#",
    "audit-col-time": "समय",
    "audit-col-what": "क्या हुआ",
    "audit-col-proof": "प्रमाण कोड",
    "audit-empty-title": "अभी तक कोई गतिविधि नहीं",
    "audit-empty-note": "हर कार्रवाई यहाँ स्वतः दर्ज की जाएगी।",
    "docs-empty-title": "अभी तक कोई निरीक्षण रिकॉर्ड नहीं",
    "docs-empty-note": "नमूना दस्तावेज़ आज़माएँ, या शुरू करने के लिए अपने रिकॉर्ड अपलोड करें।",
    "reports-empty-title": "अभी तक कोई रिपोर्ट नहीं",
    "reports-empty-note": "अपनी पहली रिपोर्ट बनाने के लिए होम पेज पर सत्यापन शुरू करें।",
    "download-verified-file": "सत्यापित फ़ाइल डाउनलोड करें",
    "confidence-word": "विश्वास",
    "page-word": "पृष्ठ",
    "item-singular": "आइटम",
    "item-plural": "आइटम",
    "record-singular": "रिकॉर्ड",
    "record-plural": "रिकॉर्ड",
    "finding-singular": "निष्कर्ष",
    "finding-plural": "निष्कर्ष",
    "file-singular": "फ़ाइल",
    "file-plural": "फ़ाइलें",
    "report-file-singular": "रिपोर्ट फ़ाइल",
    "report-file-plural": "रिपोर्ट फ़ाइलें",
    "severity-critical": "गंभीर",
    "severity-high": "उच्च",
    "severity-medium": "मध्यम",
    "severity-low": "निम्न",
    "system-assessment-label": "सिस्टम मूल्यांकन",
    "evidence-label": "साक्ष्य",
    "officer-decision-label": "अधिकारी निर्णय",
    "decision-accept-btn": "स्वीकार करें",
    "decision-reject-btn": "अस्वीकार करें",
    "decision-review-btn": "समीक्षा हेतु भेजें",
    "decision-remarks-label": "टिप्पणी",
    "decision-remarks-placeholder": "रिकॉर्ड के लिए वैकल्पिक टिप्पणी",
    "decision-change": "निर्णय बदलें",
    "decision-accepted": "स्वीकृत",
    "decision-rejected": "अस्वीकृत",
    "decision-review-sent": "समीक्षा हेतु भेजा गया",
    "decision-by": "द्वारा",
    "pct-confidence": "{n}% विश्वास",
    "duration-summary": "{s} सेकंड · {n} चरण",
    "pending-none-title": "कोई निरीक्षण रिकॉर्ड नहीं जोड़ा गया",
    "pending-none-note": "शुरू करने के लिए अपने निरीक्षण रिकॉर्ड अपलोड करें या नमूना सेट लोड करें।",
    "pending-none-cta": "रिकॉर्ड जोड़ें",
    "pending-awaiting-title": "{n} {records} सत्यापन की प्रतीक्षा में",
    "pending-awaiting-note": "{equipment} को कवर करता है। साक्ष्य और तकनीकी डेटा जाँचने के लिए सत्यापन शुरू करें।",
    "pending-awaiting-cta": "सत्यापन शुरू करें",
    "pending-review-title": "{n} {findings} अधिकारी समीक्षा की प्रतीक्षा में",
    "pending-review-note": "साक्ष्य सत्यापित किया जा चुका है। रिपोर्ट अंतिम होने से पहले हर निष्कर्ष पर निर्णय आवश्यक है।",
    "pending-review-cta": "निष्कर्षों की समीक्षा करें",
    "pending-clarify-title": "{n} {findings} आगे समीक्षा हेतु भेजे गए",
    "pending-clarify-note": "समीक्षा अधिकारी द्वारा अतिरिक्त जानकारी हेतु चिह्नित।",
    "pending-clarify-cta": "देखें",
    "pending-complete-title": "सत्यापन पूर्ण — सभी निष्कर्ष स्वीकृत",
    "pending-complete-rejected-title": "सत्यापन पूर्ण — कुछ निष्कर्ष अस्वीकृत",
    "pending-complete-note": "साक्ष्य-आधारित रिपोर्ट डाउनलोड के लिए तैयार है।",
    "pending-complete-cta": "रिपोर्ट देखें",
    "pending-approval-note": "इस निरीक्षण को पूरा करने के लिए रिपोर्ट तैयार करें।",
    "pending-approval-cta": "रिपोर्ट तैयार करें",
    "status-action-required": "कार्रवाई आवश्यक",
    "status-under-review": "समीक्षाधीन",
    "status-needs-clarification": "स्पष्टीकरण आवश्यक",
    "status-awaiting-approval": "अनुमोदन की प्रतीक्षा में",
    "status-completed": "पूर्ण",
    "toast-demo-loaded": "5 नमूना दस्तावेज़ लोड किए गए — सब कुछ इसी कंप्यूटर पर रहता है।",
    "toast-upload": "{n} {files} अपलोड और संसाधित की गईं।",
    "toast-run-complete": "सत्यापन पूर्ण। {n} {findings} साक्ष्य सहित मिले और {m} {reportFiles} तैयार हुईं।",
    "toast-reset": "फिर से शुरू किया गया — सारा डेटा हटा दिया गया।",
    "toast-decision-accept": "निष्कर्ष स्वीकृत किया गया और इस डिवाइस पर दर्ज किया गया।",
    "toast-decision-reject": "निष्कर्ष अस्वीकृत किया गया और इस डिवाइस पर दर्ज किया गया।",
    "toast-decision-review": "निष्कर्ष समीक्षा हेतु भेजा गया और इस डिवाइस पर दर्ज किया गया।",
    "lang-toggle": "English",
  },
};

function t(key, vars) {
  const dict = LANG_STRINGS[appState.lang] || LANG_STRINGS.en;
  let str = dict[key] ?? LANG_STRINGS.en[key] ?? key;
  if (vars) {
    Object.entries(vars).forEach(([k, v]) => {
      str = str.replaceAll(`{${k}}`, v);
    });
  }
  return str;
}

function plural(n, singularKey, pluralKey) {
  return t(n === 1 ? singularKey : pluralKey);
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

function shortTime(value) {
  const date = new Date(value);
  const locale = appState.lang === "hi" ? "hi-IN" : undefined;
  return Number.isNaN(date.valueOf()) ? "—" : date.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function shortDate(value) {
  const date = value ? new Date(value) : new Date();
  const locale = appState.lang === "hi" ? "hi-IN" : undefined;
  return Number.isNaN(date.valueOf()) ? "—" : date.toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" });
}

const EVENT_LABEL_KEYS = {
  "workspace.bundle.loaded": "event-bundle-loaded",
  "document.ingested": "event-document-ingested",
  "agent.run.started": "event-run-started",
  "model.route.selected": "event-route-selected",
  "tool.execution.completed": "event-tool-completed",
  "agent.findings.verified": "event-findings-verified",
  "artifact.bundle.created": "event-artifact-created",
};

function humanizeEventType(type) {
  const key = EVENT_LABEL_KEYS[type];
  if (key) return t(key);
  return type.replaceAll(".", " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function routeStatusLabel(status) {
  return status === "ready" ? t("route-ready") : t("route-backup");
}

function ledgerHeadLabel(head) {
  return head === "GENESIS" ? t("not-started") : head;
}

const VIEW_LABEL_KEYS = {
  overview: "nav-home",
  evidence: "nav-documents",
  deliverables: "nav-reports",
  governance: "nav-privacy",
};

async function api(path, options = {}) {
  const response = await fetch(path, options);
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : null;
  if (!response.ok) {
    throw new Error(payload?.detail || `Request failed (${response.status})`);
  }
  return payload;
}

function showToast(message, error = false) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.toggle("error", error);
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function setBusy(busy) {
  appState.busy = busy;
  $("#load-demo-button").disabled = busy;
  $("#reset-button").disabled = busy;
  $("#file-upload").disabled = busy;
  const documents = appState.payload?.workspace?.documents || [];
  $("#run-button").disabled = busy || documents.length === 0;
  updateActionEmphasis();
}

function updateActionEmphasis() {
  const documents = appState.payload?.workspace?.documents || [];
  const hasRun = !!latestRun();
  const runButton = $("#run-button");
  const demoButton = $("#load-demo-button");
  const hint = $("#actions-hint");
  if (documents.length === 0) {
    runButton.classList.remove("primary-button");
    runButton.classList.add("ghost-button");
    demoButton.classList.remove("ghost-button", "text-button");
    demoButton.classList.add("primary-button");
    hint.textContent = t("actions-hint-empty");
  } else {
    runButton.classList.remove("ghost-button");
    runButton.classList.add("primary-button");
    demoButton.classList.remove("primary-button");
    demoButton.classList.add("ghost-button");
    hint.textContent = hasRun ? t("actions-hint-done") : t("actions-hint-ready");
  }
  renderActionCards();
  renderPendingActions();
}

function updateStepsGuide() {
  const documents = appState.payload?.workspace?.documents || [];
  const hasRun = !!latestRun();
  const step1 = document.querySelector('.step-item[data-step="1"]');
  const step2 = document.querySelector('.step-item[data-step="2"]');
  const step3 = document.querySelector('.step-item[data-step="3"]');
  [step1, step2, step3].forEach((item) => item.classList.remove("active", "done"));
  if (documents.length === 0) {
    step1.classList.add("active");
  } else if (!hasRun) {
    step1.classList.add("done");
    step2.classList.add("active");
  } else {
    step1.classList.add("done");
    step2.classList.add("done");
    step3.classList.add("active", "done");
  }
}

function activateView(view) {
  appState.activeView = view;
  $$(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === view));
  $$(".view").forEach((item) => item.classList.toggle("active", item.id === `view-${view}`));
  $("#view-label").textContent = t(VIEW_LABEL_KEYS[view] || view);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function latestRun() {
  return appState.payload?.workspace?.runs?.[0] || null;
}

function render(payload) {
  appState.payload = payload;
  const workspace = payload.workspace;
  const sovereignty = payload.sovereignty;
  const run = workspace.runs?.[0] || null;
  appState.evidenceById.clear();
  (run?.evidence || []).forEach((item) => appState.evidenceById.set(item.id, item));

  renderSovereignty(sovereignty);
  renderDocuments(workspace.documents);
  renderRun(run);
  renderArtifacts(run?.artifacts || []);
  renderAudit(workspace.audit_events || [], sovereignty);

  $("#nav-doc-count").textContent = workspace.documents.length;
  $("#stat-documents").textContent = workspace.documents.length;
  $("#stat-supported").textContent = run ? run.metrics.supported_findings : "—";
  $("#run-button").disabled = appState.busy || workspace.documents.length === 0;
  updateStepsGuide();
  updateActionEmphasis();
}

const POLICY_LABEL_KEYS = {
  "application-guard": "policy-app-guard",
  "gateway-blocked": "policy-gateway-blocked",
  "os-blocked": "policy-os-blocked",
};

function renderSovereignty(status) {
  const observed = status.observed_external_connections;
  $("#external-count").textContent = observed == null ? "N/A" : observed;
  $("#proof-count").textContent = status.application_external_requests;
  $("#gov-outbound").textContent = status.application_external_requests;
  $("#dns-value").textContent = status.dns_requests;
  const policyKey = POLICY_LABEL_KEYS[status.egress_policy];
  $("#policy-value").textContent = policyKey ? t(policyKey) : status.egress_policy.replaceAll("-", " ");
  $("#ledger-valid").textContent = status.ledger_valid ? t("ledger-verified") : t("ledger-broken");
  $("#ledger-valid").style.color = status.ledger_valid ? "var(--mint)" : "var(--red)";
  $("#ledger-short").textContent = `${t("what-happened-prefix")} · ${ledgerHeadLabel(status.ledger_head)}`;
  $("#side-security-status").textContent = status.enforcement === "enforced" ? t("security-locked-down") : t("security-checking");
  $("#scope-note").textContent = status.scope_note;
  $("#governance-mode").textContent = status.enforcement === "enforced" ? t("governance-locked") : t("governance-checking");
  $("#firewall-control").textContent = status.enforcement === "enforced" ? t("control-4-locked") : t("control-4-pending");
  $("#network-pill").title = `${t("privacy-fact-1")}: ${status.application_external_requests}`;
  if ($("#proof-count-gov")) $("#proof-count-gov").textContent = status.application_external_requests;
  if ($("#external-api-count")) $("#external-api-count").textContent = status.application_external_requests;
  if ($("#external-upload-count")) $("#external-upload-count").textContent = status.application_external_requests;
  if ($("#doc-leave-count")) $("#doc-leave-count").textContent = 0;
}

function documentIcon(category) {
  if (category.includes("SOP")) return "SOP";
  if (category.includes("Inspection")) return "PDF";
  if (category.includes("drawing")) return "P&ID";
  if (category.includes("Sensor")) return "CSV";
  if (category.includes("image")) return "IMG";
  return "DOC";
}

function renderDocuments(documents) {
  const container = $("#document-grid");
  if (!documents.length) {
    container.innerHTML = `<div class="empty-state"><div><strong>${t("docs-empty-title")}</strong><span>${t("docs-empty-note")}</span></div></div>`;
    $("#evidence-panel").classList.add("hidden");
    return;
  }
  container.innerHTML = documents.map((document) => `
    <article class="document-card">
      <div class="doc-icon">${escapeHtml(documentIcon(document.category))}</div>
      <h3 title="${escapeHtml(document.name)}">${escapeHtml(document.name)}</h3>
      <p>${escapeHtml(document.category)} · ${escapeHtml(document.parser)}</p>
      <div class="doc-meta"><span>${formatBytes(document.size_bytes)}</span><span>${Math.round(document.parser_confidence * 100)}% ${escapeHtml(t("confidence-word"))}</span></div>
      <div class="doc-tags">${document.equipment_tags.slice(0, 3).map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}</div>
    </article>
  `).join("");
  renderEvidence(latestRun()?.evidence || []);
}

function renderEvidence(evidence) {
  const panel = $("#evidence-panel");
  if (!evidence.length) {
    panel.classList.add("hidden");
    return;
  }
  panel.classList.remove("hidden");
  $("#evidence-count").textContent = `${evidence.length} ${plural(evidence.length, "item-singular", "item-plural")}`;
  $("#evidence-list").innerHTML = evidence.map((item) => `
    <div class="evidence-row" data-evidence-id="${escapeHtml(item.id)}" tabindex="0">
      <b>${escapeHtml(item.id)}</b>
      <p>${escapeHtml(item.text)}</p>
      <span>${escapeHtml(t("page-word"))} ${item.page} · ${Math.round(item.confidence * 100)}%</span>
    </div>
  `).join("");
}

const DECISION_META = {
  accept: { labelKey: "decision-accepted", cls: "decision-accept" },
  reject: { labelKey: "decision-rejected", cls: "decision-reject" },
  review: { labelKey: "decision-review-sent", cls: "decision-review" },
};

const SEVERITY_KEYS = {
  critical: "severity-critical",
  high: "severity-high",
  medium: "severity-medium",
  low: "severity-low",
};

function renderRun(run) {
  const results = $("#run-results");
  if (!run) {
    results.classList.add("hidden");
    return;
  }
  results.classList.remove("hidden");
  $("#findings-list").innerHTML = run.findings.map((finding) => {
    const decision = appState.decisions.get(finding.id);
    const severityLabel = t(SEVERITY_KEYS[finding.severity] || finding.severity) || finding.severity.toUpperCase();
    return `
    <article class="finding-card" data-severity="${escapeHtml(finding.severity)}">
      <i class="severity-bar"></i>
      <div class="finding-body">
        <div class="finding-head">
          <span class="severity-label">${escapeHtml(severityLabel)}</span>
          <h3>${escapeHtml(finding.title)}</h3>
          <span class="confidence">${escapeHtml(t("pct-confidence", { n: Math.round(finding.confidence * 100) }))}</span>
        </div>
        <span class="assessment-label">${escapeHtml(t("system-assessment-label"))}</span>
        <p>${escapeHtml(finding.observation)}</p>
        <span class="evidence-label">${escapeHtml(t("evidence-label"))}</span>
        <div class="evidence-chips">
          ${finding.evidence_ids.map((id) => `<button class="evidence-chip" data-evidence-id="${escapeHtml(id)}">${escapeHtml(id)}</button>`).join("")}
        </div>
        <div class="decision-panel" data-finding-id="${escapeHtml(finding.id)}">
          <span class="decision-label">${escapeHtml(t("officer-decision-label"))}</span>
          ${decision ? `
            <div class="decision-result ${DECISION_META[decision.action].cls}">
              <b>${escapeHtml(t(DECISION_META[decision.action].labelKey))}</b>
              <span>${escapeHtml(t("decision-by"))} ${escapeHtml(decision.approver)} · ${escapeHtml(decision.date)}</span>
              ${decision.remarks ? `<p>${escapeHtml(decision.remarks)}</p>` : ""}
              <button class="text-button decision-edit" data-finding-id="${escapeHtml(finding.id)}">${escapeHtml(t("decision-change"))}</button>
            </div>
          ` : `
            <div class="decision-actions">
              <button class="decision-button accept" data-action="accept" data-finding-id="${escapeHtml(finding.id)}">${escapeHtml(t("decision-accept-btn"))}</button>
              <button class="decision-button reject" data-action="reject" data-finding-id="${escapeHtml(finding.id)}">${escapeHtml(t("decision-reject-btn"))}</button>
              <button class="decision-button review" data-action="review" data-finding-id="${escapeHtml(finding.id)}">${escapeHtml(t("decision-review-btn"))}</button>
            </div>
            <label class="decision-remarks-label" for="remarks-${escapeHtml(finding.id)}">${escapeHtml(t("decision-remarks-label"))}</label>
            <textarea class="decision-remarks" id="remarks-${escapeHtml(finding.id)}" rows="2" placeholder="${escapeHtml(t("decision-remarks-placeholder"))}"></textarea>
          `}
        </div>
      </div>
    </article>
  `;
  }).join("");

  $("#routes-list").innerHTML = run.routes.map((route) => `
    <article class="route-card">
      <div class="route-top"><h3>${escapeHtml(route.selected_profile)}</h3><span class="route-status ${route.runtime_status}">${escapeHtml(routeStatusLabel(route.runtime_status))}</span></div>
      <span class="route-model">${escapeHtml(route.active_executor)}</span>
      <div class="route-reason">${escapeHtml(route.preferred_model)}<br />${escapeHtml(route.reasons[0])}</div>
      <div class="score-track"><i style="width:${Math.round(route.score * 100)}%"></i></div>
    </article>
  `).join("");

  $("#timeline-list").innerHTML = run.steps.map((step, index) => `
    <article class="timeline-item">
      <div class="timeline-dot">${index + 1}</div>
      <h4>${escapeHtml(step.title)}</h4>
      <p>${escapeHtml(step.tool || step.detail)}</p>
    </article>
  `).join("");
  $("#run-duration").textContent = t("duration-summary", { s: (run.metrics.duration_ms / 1000).toFixed(2), n: run.steps.length });
  renderEvidence(run.evidence);
}

function recordDecision(findingId, action) {
  const textarea = document.querySelector(`#remarks-${CSS.escape(findingId)}`);
  const remarks = textarea ? textarea.value.trim() : "";
  const approver = document.querySelector(".operator strong")?.textContent?.trim() || "Reviewer";
  appState.decisions.set(findingId, {
    action,
    remarks,
    approver,
    date: shortDate(),
  });
  renderRun(latestRun());
  const toastKeys = { accept: "toast-decision-accept", reject: "toast-decision-reject", review: "toast-decision-review" };
  showToast(t(toastKeys[action]));
}

function artifactExtension(name) {
  return name.split(".").pop().toUpperCase();
}

function renderArtifacts(artifacts) {
  const container = $("#artifact-grid");
  if (!artifacts.length) {
    container.innerHTML = `<div class="empty-state"><div><strong>${t("reports-empty-title")}</strong><span>${t("reports-empty-note")}</span></div></div>`;
    return;
  }
  container.innerHTML = artifacts.map((artifact) => `
    <article class="artifact-card">
      <div class="artifact-icon">${escapeHtml(artifactExtension(artifact.name))}</div>
      <h3>${escapeHtml(artifact.name)}</h3>
      <p>${escapeHtml(artifact.description)}</p>
      <div class="artifact-meta"><span>${formatBytes(artifact.size_bytes)}</span><span>SHA ${escapeHtml(artifact.sha256.slice(0, 10))}</span></div>
      <a class="primary-button" href="${escapeHtml(artifact.download_url)}"><span>${escapeHtml(t("download-verified-file"))}</span><b>↓</b></a>
    </article>
  `).join("");
}

function renderAudit(events, sovereignty) {
  $("#audit-head").textContent = ledgerHeadLabel(sovereignty.ledger_head);
  const table = $("#audit-table");
  const rows = events.slice().reverse();
  table.innerHTML = `
    <div class="audit-row header"><span>${escapeHtml(t("audit-col-num"))}</span><span>${escapeHtml(t("audit-col-time"))}</span><span>${escapeHtml(t("audit-col-what"))}</span><span>${escapeHtml(t("audit-col-proof"))}</span></div>
    ${rows.map((event) => `
      <div class="audit-row">
        <span>#${String(event.sequence).padStart(3, "0")}</span>
        <span>${escapeHtml(shortTime(event.timestamp))}</span>
        <span class="event-type">${escapeHtml(humanizeEventType(event.type))}<small>${escapeHtml(Object.values(event.details || {}).slice(0, 2).join(" · ").slice(0, 100))}</small></span>
        <code>${escapeHtml(event.hash.slice(0, 12))}</code>
      </div>
    `).join("") || `<div class="empty-state"><div><strong>${t("audit-empty-title")}</strong><span>${t("audit-empty-note")}</span></div></div>`}
  `;
}

function renderActionCards() {
  const documents = appState.payload?.workspace?.documents || [];
  const run = latestRun();
  const startCard = $("#action-card-start");
  const verifyCard = $("#action-card-verify");
  const reportCard = $("#action-card-report");
  if (!startCard || !verifyCard || !reportCard) return;
  verifyCard.classList.toggle("disabled-card", documents.length === 0);
  reportCard.classList.toggle("disabled-card", !run || !(run.artifacts || []).length);
}

function renderPendingActions() {
  const list = $("#pending-actions-list");
  const section = $("#pending-actions-section");
  if (!list || !section) return;
  const documents = appState.payload?.workspace?.documents || [];
  const run = latestRun();

  const items = [];

  if (documents.length === 0) {
    items.push({
      title: t("pending-none-title"),
      status: t("status-action-required"),
      statusClass: "status-action",
      note: t("pending-none-note"),
      view: "evidence",
      cta: t("pending-none-cta"),
    });
  } else if (!run) {
    const equipment = [...new Set(documents.flatMap((doc) => doc.equipment_tags || []))].slice(0, 2).join(", ") || documents.length + " " + plural(documents.length, "record-singular", "record-plural");
    items.push({
      title: t("pending-awaiting-title", { n: documents.length, records: plural(documents.length, "record-singular", "record-plural") }),
      status: t("status-action-required"),
      statusClass: "status-action",
      note: t("pending-awaiting-note", { equipment: escapeHtml(equipment) }),
      view: "overview",
      cta: t("pending-awaiting-cta"),
    });
  } else {
    const findings = run.findings || [];
    const undecided = findings.filter((f) => !appState.decisions.has(f.id));
    const decided = findings.filter((f) => appState.decisions.has(f.id));

    if (undecided.length > 0) {
      items.push({
        title: t("pending-review-title", { n: undecided.length, findings: plural(undecided.length, "finding-singular", "finding-plural") }),
        status: t("status-under-review"),
        statusClass: "status-review",
        note: t("pending-review-note"),
        view: "overview",
        cta: t("pending-review-cta"),
      });
    }
    if (decided.length > 0) {
      const rejected = decided.filter((f) => appState.decisions.get(f.id).action === "reject").length;
      const review = decided.filter((f) => appState.decisions.get(f.id).action === "review").length;
      if (review > 0) {
        items.push({
          title: t("pending-clarify-title", { n: review, findings: plural(review, "finding-singular", "finding-plural") }),
          status: t("status-needs-clarification"),
          statusClass: "status-clarify",
          note: t("pending-clarify-note"),
          view: "overview",
          cta: t("pending-clarify-cta"),
        });
      }
      if (undecided.length === 0) {
        const hasArtifacts = (run.artifacts || []).length > 0;
        items.push({
          title: rejected > 0 ? t("pending-complete-rejected-title") : t("pending-complete-title"),
          status: hasArtifacts ? t("status-completed") : t("status-awaiting-approval"),
          statusClass: hasArtifacts ? "status-complete" : "status-approval",
          note: hasArtifacts ? t("pending-complete-note") : t("pending-approval-note"),
          view: "deliverables",
          cta: hasArtifacts ? t("pending-complete-cta") : t("pending-approval-cta"),
        });
      }
    }
  }

  if (!items.length) {
    section.classList.add("hidden");
    return;
  }
  section.classList.remove("hidden");
  list.innerHTML = items.map((item) => `
    <article class="pending-item">
      <div class="pending-status ${item.statusClass}">${escapeHtml(item.status)}</div>
      <div class="pending-body">
        <h3>${escapeHtml(item.title)}</h3>
        <p>${item.note}</p>
      </div>
      <button class="outline-button pending-cta" data-view-link="${escapeHtml(item.view)}">${escapeHtml(item.cta)}</button>
    </article>
  `).join("");
}

function openEvidence(id) {
  const evidence = appState.evidenceById.get(id);
  if (!evidence) return;
  $("#dialog-title").textContent = evidence.document_name;
  $("#dialog-meta").textContent = `${t("page-word")} ${evidence.page} · ${Math.round(evidence.confidence * 100)}% ${t("confidence-word")} · ${evidence.id}`;
  $("#dialog-text").textContent = evidence.text;
  const [x, y, width, height] = evidence.bbox;
  const region = $("#bbox-region");
  region.style.left = `${Math.min(90, x * 100)}%`;
  region.style.top = `${Math.min(82, y * 100)}%`;
  region.style.width = `${Math.max(8, Math.min(95, width * 100))}%`;
  region.style.height = `${Math.max(12, Math.min(80, height * 100))}%`;
  const source = appState.payload.workspace.documents.find((document) => document.id === evidence.document_id);
  const link = $("#dialog-source-link");
  if (source) {
    link.href = `/api/documents/${encodeURIComponent(source.id)}/content#page=${evidence.page}`;
    link.classList.remove("hidden");
  } else {
    link.classList.add("hidden");
  }
  $("#evidence-dialog").showModal();
}

async function loadState() {
  try {
    render(await api("/api/state"));
  } catch (error) {
    showToast(error.message, true);
  }
}

async function loadDemo() {
  if (appState.busy) return;
  setBusy(true);
  const button = $("#load-demo-button");
  const original = button.innerHTML;
  button.textContent = t("load-demo-loading");
  try {
    const payload = await api("/api/demo/load", { method: "POST" });
    render(payload);
    showToast(t("toast-demo-loaded"));
  } catch (error) {
    showToast(error.message, true);
  } finally {
    button.innerHTML = original;
    setBusy(false);
  }
}

async function animateProgress() {
  const phases = [
    [14, t("progress-phase-1")],
    [34, t("progress-phase-2")],
    [55, t("progress-phase-3")],
    [76, t("progress-phase-4")],
    [92, t("progress-phase-5")],
    [100, t("progress-phase-6")],
  ];
  for (const [percent, label] of phases) {
    $("#progress-label").textContent = label;
    $("#progress-percent").textContent = `${percent}%`;
    $("#progress-bar").style.width = `${percent}%`;
    await new Promise((resolve) => setTimeout(resolve, 360));
  }
}

async function runWorkflow() {
  if (appState.busy || !appState.payload?.workspace?.documents?.length) return;
  setBusy(true);
  appState.decisions.clear();
  $("#run-progress").classList.remove("hidden");
  $("#run-results").classList.add("hidden");
  try {
    const [result] = await Promise.all([api("/api/runs", { method: "POST" }), animateProgress()]);
    const fresh = await api("/api/state");
    render(fresh);
    showToast(t("toast-run-complete", {
      n: result.run.findings.length,
      findings: plural(result.run.findings.length, "finding-singular", "finding-plural"),
      m: result.run.artifacts.length,
      reportFiles: plural(result.run.artifacts.length, "report-file-singular", "report-file-plural"),
    }));
    $("#run-results").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    showToast(error.message, true);
    $("#run-results").classList.toggle("hidden", !latestRun());
  } finally {
    $("#run-progress").classList.add("hidden");
    setBusy(false);
  }
}

async function resetWorkspace() {
  if (appState.busy || !window.confirm(t("reset-confirm"))) return;
  setBusy(true);
  try {
    appState.decisions.clear();
    render(await api("/api/workspace/reset", { method: "POST" }));
    activateView("overview");
    showToast(t("toast-reset"));
  } catch (error) {
    showToast(error.message, true);
  } finally {
    setBusy(false);
  }
}

async function uploadFiles(event) {
  const files = [...event.target.files];
  if (!files.length || appState.busy) return;
  setBusy(true);
  const body = new FormData();
  files.forEach((file) => body.append("files", file));
  try {
    render(await api("/api/documents", { method: "POST", body }));
    showToast(t("toast-upload", { n: files.length, files: plural(files.length, "file-singular", "file-plural") }));
  } catch (error) {
    showToast(error.message, true);
  } finally {
    event.target.value = "";
    setBusy(false);
  }
}

document.addEventListener("click", (event) => {
  const nav = event.target.closest("[data-view]");
  if (nav) activateView(nav.dataset.view);
  const viewLink = event.target.closest("[data-view-link]");
  if (viewLink) activateView(viewLink.dataset.viewLink);
  const evidence = event.target.closest("[data-evidence-id]");
  if (evidence && !event.target.closest(".decision-panel")) openEvidence(evidence.dataset.evidenceId);
  const decisionButton = event.target.closest(".decision-button");
  if (decisionButton) recordDecision(decisionButton.dataset.findingId, decisionButton.dataset.action);
  const decisionEdit = event.target.closest(".decision-edit");
  if (decisionEdit) {
    appState.decisions.delete(decisionEdit.dataset.findingId);
    renderRun(latestRun());
  }
  const actionCard = event.target.closest(".action-card");
  if (actionCard && !actionCard.classList.contains("disabled-card")) {
    if (actionCard.id === "action-card-start") {
      activateView("evidence");
    } else if (actionCard.id === "action-card-verify") {
      activateView("overview");
      if (!appState.busy && appState.payload?.workspace?.documents?.length) runWorkflow();
    } else if (actionCard.id === "action-card-report") {
      activateView("deliverables");
    }
  }
});

document.addEventListener("keydown", (event) => {
  const evidence = event.target.closest?.(".evidence-row[data-evidence-id]");
  if (evidence && (event.key === "Enter" || event.key === " ")) openEvidence(evidence.dataset.evidenceId);
});

$("#load-demo-button").addEventListener("click", loadDemo);
$("#run-button").addEventListener("click", runWorkflow);
$("#reset-button").addEventListener("click", resetWorkspace);
$("#refresh-button").addEventListener("click", loadState);
$("#file-upload").addEventListener("change", uploadFiles);
$(".dialog-close").addEventListener("click", () => $("#evidence-dialog").close());
$("#evidence-dialog").addEventListener("click", (event) => {
  if (event.target === $("#evidence-dialog")) $("#evidence-dialog").close();
});

function applyLanguage() {
  $$("[data-i18n]").forEach((el) => {
    el.innerHTML = t(el.dataset.i18n);
  });
  $$("[data-i18n-html]").forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });
  $$("[data-i18n-aria]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
  });
  const toggle = $("#lang-toggle");
  if (toggle) toggle.textContent = t("lang-toggle");
  document.documentElement.lang = appState.lang;

  // Re-render everything that was built dynamically in the previous language.
  if (appState.payload) {
    render(appState.payload);
  } else {
    updateActionEmphasis();
  }
}

const langToggle = $("#lang-toggle");
if (langToggle) {
  langToggle.addEventListener("click", () => {
    appState.lang = appState.lang === "en" ? "hi" : "en";
    applyLanguage();
  });
}
applyLanguage();

loadState();
setInterval(async () => {
  if (appState.busy || document.hidden) return;
  try {
    const status = await api("/api/sovereignty");
    renderSovereignty(status);
  } catch (_) {
    // The visible health state stays at the last verified observation.
  }
}, 10000);