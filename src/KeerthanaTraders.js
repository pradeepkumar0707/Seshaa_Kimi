import React, { useState, useEffect, useCallback } from 'react';
import { Home, Users, Store, Search, Plus, Trash2, FileText, Loader, AlertCircle, RefreshCw, Edit, X, Lock } from 'lucide-react';
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBpXvNm_ZK3-D1BMtHuIxl3A8P8BmX1bbw",
  authDomain: "pradeepcheck-2c7a5.firebaseapp.com",
  projectId: "pradeepcheck-2c7a5",
  storageBucket: "pradeepcheck-2c7a5.firebasestorage.app",
  messagingSenderId: "398673958396",
  appId: "1:398673958396:web:de3ce92ac2de2f236c4e79",
  measurementId: "G-QDLMS98XK2"
};

// Single authentication password - change this to your desired password
const APP_PASSWORD = "seshaa123";

const KeerthanaTraders = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState('home');
  const [farmers, setFarmers] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [debts, setDebts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [connectionError, setConnectionError] = useState(null);
  const [fromDate, setFromDate] = useState("");
  const [editingPeriodId, setEditingPeriodId] = useState(null);

const [editingPeriod, setEditingPeriod] = useState({
  fromDate: "",
  toDate: "",
  thing: "",
  kilos: "",
  ratePerKg: "",
  entries: ""
});
  const [toDate, setToDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("Completed");
  const [statementData, setStatementData] = useState([]);
  const [debtTypeFilter, setDebtTypeFilter] = useState("All");
  const [editingDebt, setEditingDebt] = useState(null);
  const [debtSearch, setDebtSearch] = useState("");
  const [debtSearchDate, setDebtSearchDate] = useState("");
  const [viewDebt, setViewDebt] = useState(null);
  const [showDebtStatement, setShowDebtStatement] = useState(false);
  const [debtBrokerFilter, setDebtBrokerFilter] = useState("");
  const [showOthersPurchase, setShowOthersPurchase] = useState(false);
const [customPurchaseThing, setCustomPurchaseThing] = useState("");
   const [purchase, setPurchase] = useState({
  date: new Date().toISOString().split("T")[0],
  thing: "",
  kilos: "",
  ratePerKg: "",
  entries: "",
  company: "",
  splits: [],
  ratePeriods: [],
  totalKg: 0,
  totalAmount: 0
});
const downloadPurchaseExcel = (purchaseData, purchaseId) => {
  if (!purchaseData) {
    alert("No purchase data found");
    return;
  }

  const periods = purchaseData.ratePeriods || [];

  if (periods.length === 0) {
    alert("No purchase periods found");
    return;
  }

  const excelData = [];

  // 🔥 GRAND TOTAL AMOUNT ONLY
  let grandTotalAmount = 0;

  periods.forEach((period) => {
    const company =
      period.company ||
      purchaseData.company ||
      "";

    const product =
      period.thing ||
      "";

    const rate =
      Number(period.ratePerKg || 0);

    // =========================
    // INDIVIDUAL ENTRIES
    // =========================
    (period.splits || []).forEach((item) => {
      const weightKg =
        Number(item.weightKg || 0);

      const quintals =
        weightKg / 100;

      const amount =
        Number(
          item.amount ||
          (weightKg * rate)
        );

      excelData.push({
        "Date": item.date || "",
        "Name": item.name || "",
        "பொருள்": product,
        "Company": company,
        "Quintals": Number(quintals.toFixed(2)),
        "Rate": rate,
        "Amount": Math.round(amount)
      });
    });

    // =========================
    // PERIOD TOTAL
    // =========================
    const periodAmount =
      Number(period.totalAmount || 0);

    excelData.push({
      "Date": "",
      "Name": "",
      "பொருள்": `${product} TOTAL`,
      "Company": company,
      "Quintals": Number(
        (Number(period.totalKg || 0) / 100).toFixed(2)
      ),
      "Rate": rate,
      "Amount": Math.round(periodAmount)
    });

    // ✅ ADD PERIOD TOTAL TO GRAND TOTAL
    grandTotalAmount += periodAmount;

    // =========================
    // BLANK ROW
    // =========================
    excelData.push({
      "Date": "",
      "Name": "",
      "பொருள்": "",
      "Company": "",
      "Quintals": "",
      "Rate": "",
      "Amount": ""
    });
  });

  // =========================
  // 🔥 GRAND TOTAL - AMOUNT ONLY
  // =========================
  excelData.push({
    "Date": "",
    "Name": "",
    "பொருள்": "GRAND TOTAL",
    "Company": "",
    "Quintals": "",
    "Rate": "",
    "Amount": Math.round(grandTotalAmount)
  });

  // =========================
  // CREATE EXCEL SHEET
  // =========================
  const ws = XLSX.utils.json_to_sheet(excelData);

  ws["!cols"] = [
    { wch: 15 }, // Date
    { wch: 20 }, // Name
    { wch: 20 }, // பொருள்
    { wch: 20 }, // Company
    { wch: 12 }, // Quintals
    { wch: 12 }, // Rate
    { wch: 18 }  // Amount
  ];

  const wb = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    wb,
    ws,
    "Purchase"
  );

  const buffer = XLSX.write(wb, {
    bookType: "xlsx",
    type: "array"
  });

  const blob = new Blob(
    [buffer],
    {
      type: "application/octet-stream"
    }
  );

  saveAs(
    blob,
    `Purchase_${purchaseId}.xlsx`
  );
};
const downloadAllPurchasesExcel = () => {
  if (!purchases || purchases.length === 0) {
    alert("No purchases found");
    return;
  }

  const excelData = [];

  // 🔥 GRAND TOTAL AMOUNT ONLY
  let grandTotalAmount = 0;

  purchases.forEach((purchaseData) => {
    const periods =
      purchaseData.ratePeriods || [];

    if (periods.length === 0) {
      return;
    }

    periods.forEach((period) => {
      const company =
        period.company ||
        purchaseData.company ||
        "";

      const product =
        period.thing ||
        "";

      const from =
        period.fromDate ||
        "";

      const to =
        period.toDate ||
        from;

      const rate =
        Number(period.ratePerKg || 0);

      // =========================
      // INDIVIDUAL ENTRIES
      // =========================
      (period.splits || []).forEach((item) => {
        const weightKg =
          Number(item.weightKg || 0);

        const quintals =
          weightKg / 100;

        const amount =
          Number(
            item.amount ||
            (weightKg * rate)
          );

        excelData.push({
          "From Date": from,
          "To Date": to,
          "Date": item.date || "",
          "Name": item.name || "",
          "பொருள்": product,
          "Company": company,
          "Quintals": Number(
            quintals.toFixed(2)
          ),
          "Rate": rate,
          "Amount": Math.round(amount)
        });
      });

      // =========================
      // PERIOD TOTAL
      // =========================
      const periodAmount =
        Number(period.totalAmount || 0);

      excelData.push({
        "From Date": "",
        "To Date": "",
        "Date": "",
        "Name": "",
        "பொருள்": `${product} TOTAL`,
        "Company": company,
        "Quintals": Number(
          (Number(period.totalKg || 0) / 100).toFixed(2)
        ),
        "Rate": rate,
        "Amount": Math.round(periodAmount)
      });

      // ✅ ADD ONLY PERIOD TOTAL
      grandTotalAmount += periodAmount;

      // =========================
      // BLANK ROW
      // =========================
      excelData.push({
        "From Date": "",
        "To Date": "",
        "Date": "",
        "Name": "",
        "பொருள்": "",
        "Company": "",
        "Quintals": "",
        "Rate": "",
        "Amount": ""
      });
    });
  });

  if (excelData.length === 0) {
    alert("No purchase periods found");
    return;
  }

  // =========================
  // 🔥 GRAND TOTAL - AMOUNT ONLY
  // =========================
  excelData.push({
    "From Date": "",
    "To Date": "",
    "Date": "",
    "Name": "",
    "பொருள்": "GRAND TOTAL",
    "Company": "",
    "Quintals": "",
    "Rate": "",
    "Amount": Math.round(grandTotalAmount)
  });

  // =========================
  // CREATE EXCEL SHEET
  // =========================
  const ws =
    XLSX.utils.json_to_sheet(excelData);

  ws["!cols"] = [
    { wch: 14 }, // From Date
    { wch: 14 }, // To Date
    { wch: 14 }, // Date
    { wch: 20 }, // Name
    { wch: 20 }, // பொருள்
    { wch: 20 }, // Company
    { wch: 12 }, // Quintals
    { wch: 12 }, // Rate
    { wch: 18 }  // Amount
  ];

  const wb = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    wb,
    ws,
    "Purchase"
  );

  const buffer = XLSX.write(wb, {
    bookType: "xlsx",
    type: "array"
  });

  const blob = new Blob(
    [buffer],
    {
      type: "application/octet-stream"
    }
  );

  saveAs(
    blob,
    `All_Purchases_${new Date()
      .toISOString()
      .split("T")[0]}.xlsx`
  );
};
const randomNames = [
  // 👨 Men
  "அருண்","கார்த்திக்","விஜய்","அஜித்","சூர்யா","தினேஷ","முருகன்","செந்தில்","கணேஷ்","குமரன்",
  "பாலா","சிவா","மணிகண்டன்","ரவி","சரவணன்","ராஜேஷ்","பிரகாஷ்","வெங்கடேஷ்","மோகன்","நவீன்",
  "அன்பு","ஆதித்யன்","மகேஷ்","யுவராஜ்","ராம்குமார்","ஜெயக்குமார்","சந்தோஷ்","கோபி","மாதவன்","கதிர்",
  "அசோக்","சுரேஷ்","பாஸ்கர்","இளங்கோ","கிருஷ்ணன்","ரமேஷ்","செல்வம்","தாமோதரன்","பாண்டியன்","வினோத்",

  // 👩 Women
  "காவ்யா","பிரியா","சுமித்ரா","ராதிகா","மாலதி","லட்சுமி","சரண்யா","விஜயலட்சுமி","மீனா","கவிதா",
  "அஞ்சலி","பவித்ரா","கலைவாணி","ஜெயந்தி","மஞ்சுளா","ரேவதி","அமுதா","சுதா","நந்தினி","சித்ரா",
  "மகேஸ்வரி","பூங்கொடி","தீபிகா","அபிநயா","ஷர்மிளா","மோகனா","வாணி","பூஜா","இந்துமதி","கோகிலா",
  "சாந்தி","உஷா","மல்லிகா","கீர்த்தனா","சந்தியா","துர்கா","பார்வதி","தேவி","மீனாட்சி","ராஜலட்சுமி",

  // 🧑‍🤝‍🧑 Gender-neutral / common Tamil
  "அரசி","செல்வி","மணி","மதி","இனியன்","தென்றல்","பொன்மொழி","தமிழ்","வளவன்","அன்பழகன்",
  "அழகன்","அழகி","நிலா","மழை","கனி","முத்து","முத்தழகி","முத்துக்குமார்","பொன்னி","வெண்ணிலா",
  "மல்லி","பூவி","குயில்","தாமரை","வானதி","மருதன்","மருதமுத்து","குரல்","இளவேந்தன்","இளமதி",

  // ➕ Extra to reach 200+
  "அகிலன்","ஆர்த்தி","கீர்த்தி","சுபாஷ்","மோகினி","சஞ்சய்","லலிதா","ஹரிணி","தேன்மொழி","பிரியதர்ஷினி",
  "ரகுநாத்","பிரேமா","வசந்தி","கார்த்திகா","நிஷாந்த்","ரேணுகா","அரவிந்த்","மித்ரா","ஜோதி","நரேஷ்",
  "கௌரி","விஷால்","பவானி","சக்தி","சக்திவேல்","சதீஷ்","பானுமதி","சுந்தர்","ராதா","கிருபா",
  "ஆதிரா","துளசி","மயில்விழி","சூர்யகாந்தி","பூங்கவி","இளஞ்செழியன்","வசந்த்","காயத்ரி","அமலா","ஹேமா"
];
const purchaseNames = [
  // 👨 Men
  "அருண்","கார்த்திக்","விஜய்","அஜித்","சூர்யா","தினேஷ","முருகன்","செந்தில்","கணேஷ்","குமரன்",
  "பாலா","சிவா","மணிகண்டன்","ரவி","சரவணன்","ராஜேஷ்","பிரகாஷ்","வெங்கடேஷ்","மோகன்","நவீன்",
  "அன்பு","ஆதித்யன்","மகேஷ்","யுவராஜ்","ராம்குமார்","ஜெயக்குமார்","சந்தோஷ்","கோபி","மாதவன்","கதிர்",
  "அசோக்","சுரேஷ்","பாஸ்கர்","இளங்கோ","கிருஷ்ணன்","ரமேஷ்","செல்வம்","தாமோதரன்","பாண்டியன்","வினோத்",

  // 👩 Women
  "காவ்யா","பிரியா","சுமித்ரா","ராதிகா","மாலதி","லட்சுமி","சரண்யா","விஜயலட்சுமி","மீனா","கவிதா",
  "அஞ்சலி","பவித்ரா","கலைவாணி","ஜெயந்தி","மஞ்சுளா","ரேவதி","அமுதா","சுதா","நந்தினி","சித்ரா",
  "மகேஸ்வரி","பூங்கொடி","தீபிகா","அபிநயா","ஷர்மிளா","மோகனா","வாணி","பூஜா","இந்துமதி","கோகிலா",
  "சாந்தி","உஷா","மல்லிகா","கீர்த்தனா","சந்தியா","துர்கா","பார்வதி","தேவி","மீனாட்சி","ராஜலட்சுமி",

  // 🧑‍🤝‍🧑 Gender-neutral / common Tamil
  "அரசி","செல்வி","மணி","மதி","இனியன்","தென்றல்","பொன்மொழி","தமிழ்","வளவன்","அன்பழகன்",
  "அழகன்","அழகி","நிலா","மழை","கனி","முத்து","முத்தழகி","முத்துக்குமார்","பொன்னி","வெண்ணிலா",
  "மல்லி","பூவி","குயில்","தாமரை","வானதி","மருதன்","மருதமுத்து","குரல்","இளவேந்தன்","இளமதி",

  // ➕ Extra to reach 200+
  "அகிலன்","ஆர்த்தி","கீர்த்தி","சுபாஷ்","மோகினி","சஞ்சய்","லலிதா","ஹரிணி","தேன்மொழி","பிரியதர்ஷினி",
  "ரகுநாத்","பிரேமா","வசந்தி","கார்த்திகா","நிஷாந்த்","ரேணுகா","அரவிந்த்","மித்ரா","ஜோதி","நரேஷ்",
  "கௌரி","விஷால்","பவானி","சக்தி","சக்திவேல்","சதீஷ்","பானுமதி","சுந்தர்","ராதா","கிருபா",
  "ஆதிரா","துளசி","மயில்விழி","சூர்யகாந்தி","பூங்கவி","இளஞ்செழியன்","வசந்த்","காயத்ரி","அமலா","ஹேமா"
];

const handlePurchaseThingSelect = (item) => {
  let selected = purchase.thing ? purchase.thing.split(",") : [];

  if (item === "Others") {
    if (showOthersPurchase) {
      setShowOthersPurchase(false);
      setCustomPurchaseThing("");

      const updated = selected.filter(val => items.includes(val));
      setPurchase({ ...purchase, thing: updated.join(",") });
    } else {
      setShowOthersPurchase(true);
    }
    return;
  }

  if (selected.includes(item)) {
    selected = selected.filter(i => i !== item);
  } else {
    selected.push(item);
  }

  setPurchase({ ...purchase, thing: selected.join(",") });
};
const handleCustomPurchaseThing = (value) => {
  setCustomPurchaseThing(value);

  let selected = purchase.thing ? purchase.thing.split(",") : [];

  selected = selected.filter(val => items.includes(val));

  if (value.trim() !== "") {
    selected.push(value.trim());
  }

  setPurchase({ ...purchase, thing: selected.join(",") });
};
const deletePurchase = async (purchaseId) => {
  if (!db || !firestoreFunctions) {
    alert("Firebase not connected");
    return;
  }

  const confirmDelete = window.confirm("Are you sure you want to delete this purchase?");
  if (!confirmDelete) return;

  try {
    await firestoreFunctions.deleteDoc(
      firestoreFunctions.doc(db, "purchases", purchaseId)
    );

    setPurchases(prev => prev.filter(p => p.id !== purchaseId));
    alert("✅ Purchase deleted successfully");
  } catch (err) {
    console.error(err);
    alert("❌ Failed to delete purchase");
  }
};
const [purchases, setPurchases] = useState([]);
const resetPurchase = () => {
  setFromDate("");
  setToDate("");
  setShowOthersPurchase(false);
  setCustomPurchaseThing("");

  setPurchase({
    date: new Date().toISOString().split("T")[0],
    thing: "",
    kilos: "",
    ratePerKg: "",
    entries: "",
    company: "",
    splits: [],
    ratePeriods: [],
    totalKg: 0,
    totalAmount: 0
  });
};

const splitPurchase = (totalKg, rate, count, fromDate, toDate, product) => {
  if (!totalKg || !count || !fromDate) return [];

  totalKg = Number(totalKg);
  rate = Number(rate);
  count = Number(count);

  // Make sure every entry can receive at least 1 kg
  if (totalKg < count) {
    alert(`Total weight must be at least ${count} kg.`);
    return [];
  }

  const start = new Date(fromDate);
  const end = new Date(toDate || fromDate);

  const days =
    Math.floor(
      (end - start) / (1000 * 60 * 60 * 24)
    ) + 1;

  // Shuffle names - repeated names are allowed
  const shuffled = [...randomNames].sort(
    () => Math.random() - 0.5
  );

  let remaining = totalKg;
  const result = [];

  const avg = totalKg / count;
  const variation = avg * 0.3;

  for (let i = 0; i < count; i++) {
    const entriesLeft = count - i;

    // Generate random date
    const randomDay = Math.floor(Math.random() * days);

    const date = new Date(start);
    date.setDate(start.getDate() + randomDay);

    let weight;

    // Last entry gets all remaining weight
    if (entriesLeft === 1) {
      weight = remaining;
    } else {
      // Reserve at least 1 kg for every remaining entry
      const minimumForOthers = entriesLeft - 1;

      const minWeight = Math.max(
        1,
        Math.floor(avg - variation)
      );

      const maxWeight = Math.min(
        Math.floor(avg + variation),
        remaining - minimumForOthers
      );

      if (maxWeight >= minWeight) {
        weight =
          Math.floor(
            Math.random() *
              (maxWeight - minWeight + 1)
          ) + minWeight;
      } else {
        // Safe fallback
        weight = Math.floor(
          remaining / entriesLeft
        );
      }
    }

    // Never allow zero or negative weight
    weight = Math.max(1, Math.floor(weight));

    // Make sure enough weight remains for the other entries
    if (entriesLeft > 1) {
      weight = Math.min(
        weight,
        remaining - (entriesLeft - 1)
      );
    }

    remaining -= weight;

    result.push({
      date: date.toISOString().split("T")[0],

      // Repeated names are allowed
      name: shuffled[i % shuffled.length],

      // Always greater than 0
      weightKg: weight,

      // Always greater than 0
      amount: Math.round(weight * rate),

      periodFromDate: fromDate,
      periodToDate: toDate || fromDate,
      periodProduct: product,
      periodRate: rate,
    });
  }

  // Sort by date
  return result.sort(
    (a, b) =>
      new Date(a.date) - new Date(b.date)
  );
};
const addPurchaseRatePeriod = () => {
  if (!fromDate || !purchase.thing || !purchase.kilos || !purchase.ratePerKg || !purchase.entries) {
    alert(
      "Please fill From Date, Product, Kilos, Rate and Number of Entries before adding."
    );
    return;
  }

  if (toDate && new Date(toDate) < new Date(fromDate)) {
    alert("To Date cannot be before From Date.");
    return;
  }

  const periodSplits = splitPurchase(
    Number(purchase.kilos),
    Number(purchase.ratePerKg),
    Number(purchase.entries),
    fromDate,
    toDate || fromDate,
    purchase.thing
  );

  const period = {
    id: Date.now(),
    fromDate,
    toDate: toDate || fromDate,
    thing: purchase.thing,
    kilos: Number(purchase.kilos),
    ratePerKg: Number(purchase.ratePerKg),
    entries: Number(purchase.entries),
    company: purchase.company || "",
    splits: periodSplits,
    totalKg: periodSplits.reduce(
      (sum, item) => sum + Number(item.weightKg || 0),
      0
    ),
    totalAmount: periodSplits.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    )
  };

  setPurchase(prev => {
    const updatedPeriods = [...prev.ratePeriods, period];

    return {
      ...prev,
      ratePeriods: updatedPeriods,
      splits: [],
      totalKg: 0,
      totalAmount: 0,

      // Keep the company
      company: prev.company
    };
  });

  // Clear only the current period fields
  setFromDate("");
  setToDate("");

  setPurchase(prev => ({
    ...prev,
    thing: "",
    kilos: "",
    ratePerKg: "",
    entries: ""
  }));
};
// ==========================================
// EDIT PURCHASE PERIOD
// ==========================================
const startEditPurchasePeriod = (period) => {
  setEditingPeriodId(period.id);

  setEditingPeriod({
    fromDate: period.fromDate || "",
    toDate: period.toDate || "",
    thing: period.thing || "",
    kilos: period.kilos || "",
    ratePerKg: period.ratePerKg || "",
    entries: period.entries || ""
  });
};


// ==========================================
// SAVE EDITED PURCHASE PERIOD
// ==========================================
const saveEditedPurchasePeriod = () => {
  const {
    fromDate,
    toDate,
    thing,
    kilos,
    ratePerKg,
    entries
  } = editingPeriod;

  // Validation
  if (
    !fromDate ||
    !thing ||
    !kilos ||
    !ratePerKg ||
    !entries
  ) {
    alert(
      "Please fill From Date, Product, Kilos, Rate and Number of Entries."
    );
    return;
  }

  if (toDate && new Date(toDate) < new Date(fromDate)) {
    alert("To Date cannot be before From Date.");
    return;
  }

  const totalKg = Number(kilos);
  const rate = Number(ratePerKg);
  const count = Number(entries);

  if (totalKg <= 0) {
    alert("Kilos must be greater than 0.");
    return;
  }

  if (rate <= 0) {
    alert("Rate must be greater than 0.");
    return;
  }

  if (count <= 0) {
    alert("Number of Entries must be greater than 0.");
    return;
  }

  // Generate new splits
  const newSplits = splitPurchase(
    totalKg,
    rate,
    count,
    fromDate,
    toDate || fromDate,
    thing
  );

  // Make sure split was successful
  if (!newSplits || newSplits.length === 0) {
    alert("Could not generate purchase entries.");
    return;
  }

  // Make sure there are no zero/empty weights
  const hasInvalidSplit = newSplits.some(
    item =>
      !item.weightKg ||
      Number(item.weightKg) <= 0 ||
      !item.amount ||
      Number(item.amount) <= 0
  );

  if (hasInvalidSplit) {
    alert(
      "Some entries have zero/empty weight or amount. Please check the values."
    );
    return;
  }

  const newTotalKg = newSplits.reduce(
    (sum, item) => sum + Number(item.weightKg || 0),
    0
  );

  const newTotalAmount = newSplits.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  setPurchase(prev => ({
    ...prev,

    ratePeriods: prev.ratePeriods.map(period => {
      if (period.id !== editingPeriodId) {
        return period;
      }

      return {
        ...period,

        fromDate: fromDate,
        toDate: toDate || fromDate,

        thing: thing,
        kilos: totalKg,
        ratePerKg: rate,
        entries: count,

        splits: newSplits,

        totalKg: newTotalKg,
        totalAmount: newTotalAmount
      };
    })
  }));

  // Close edit mode
  setEditingPeriodId(null);

  setEditingPeriod({
    fromDate: "",
    toDate: "",
    thing: "",
    kilos: "",
    ratePerKg: "",
    entries: ""
  });
};


// ==========================================
// CANCEL EDIT
// ==========================================
const cancelEditPurchasePeriod = () => {
  setEditingPeriodId(null);

  setEditingPeriod({
    fromDate: "",
    toDate: "",
    thing: "",
    kilos: "",
    ratePerKg: "",
    entries: ""
  });
};
const savePurchase = async () => {
  if (!db || !firestoreFunctions) {
    alert("Firebase not connected");
    return;
  }

  let periods = [
    ...(purchase.ratePeriods || [])
  ];

  // If user filled a period but forgot to press +
  if (
    fromDate &&
    purchase.thing &&
    purchase.kilos &&
    purchase.ratePerKg &&
    purchase.entries
  ) {

    const splits = splitPurchase(
      Number(purchase.kilos),
      Number(purchase.ratePerKg),
      Number(purchase.entries),
      fromDate,
      toDate || fromDate,
      purchase.thing
    );

    periods.push({
      id: Date.now(),

      fromDate: fromDate,

      toDate: toDate || fromDate,

      thing: purchase.thing,

      kilos: Number(purchase.kilos),

      ratePerKg:
        Number(purchase.ratePerKg),

      entries:
        Number(purchase.entries),

      company:
        purchase.company || "",

      splits: splits,

      totalKg: splits.reduce(
        (sum, item) =>
          sum + Number(
            item.weightKg || 0
          ),
        0
      ),

      totalAmount: splits.reduce(
        (sum, item) =>
          sum + Number(
            item.amount || 0
          ),
        0
      )
    });
  }

  if (periods.length === 0) {
    alert(
      "Please add at least one purchase period."
    );
    return;
  }

  // Calculate overall bill values
  const allSplits =
    periods.flatMap(
      period => period.splits || []
    );

  const totalKg =
    allSplits.reduce(
      (sum, item) =>
        sum + Number(
          item.weightKg || 0
        ),
      0
    );

  const totalAmount =
    allSplits.reduce(
      (sum, item) =>
        sum + Number(
          item.amount || 0
        ),
      0
    );

  try {

    const purchaseData = {

      company:
        purchase.company || "",

      ratePeriods:
        periods,

      splits:
        allSplits,

      totalKg:
        totalKg,

      totalAmount:
        totalAmount,

      createdAt:
        new Date().toISOString(),

      timestamp:
        Date.now()
    };

    const docRef =
      await firestoreFunctions.addDoc(
        firestoreFunctions.collection(
          db,
          "purchases"
        ),
        purchaseData
      );

    const newPurchase = {
      id: docRef.id,
      ...purchaseData
    };

    setPurchases(prev => [
      newPurchase,
      ...prev
    ]);

    alert(
      "✅ Purchase saved successfully"
    );

    resetPurchase();

  } catch (err) {

    console.error(err);

    alert(
      "❌ Failed to save purchase"
    );
  }
};
const formatWeight = (w) => {
  if (!w) return "0.00";
  return (Number(w) / 100).toFixed(2);
};
const splitWeight = (totalKg, rate) => {
  let remaining = totalKg;
  let result = [];
  let used = [];

  while (remaining > 0) {
    const name = purchaseNames.find(n => !used.includes(n));
    used.push(name);

    const weight =
      remaining > 5000
        ? Math.floor(Math.random() * 4000) + 1000
        : remaining;

    result.push({
      name,
      weight,
      amount: weight * rate
    });

    remaining -= weight;
  }

  return result;
};
useEffect(() => {
  const kilos = Number(purchase.kilos);
  const rate = Number(purchase.ratePerKg);
  const entries = Number(purchase.entries);

  if (
    !fromDate ||
    !purchase.thing ||
    kilos <= 0 ||
    rate <= 0 ||
    entries <= 0
  ) {
    setPurchase(prev => ({
      ...prev,
      splits: [],
      totalKg: 0,
      totalAmount: 0
    }));
    return;
  }

  const splits = splitPurchase(
    kilos,
    rate,
    entries,
    fromDate,
    toDate || fromDate,
    purchase.thing
  );

  const totalAmount = Math.round(
    splits.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    )
  );

  setPurchase(prev => ({
    ...prev,
    splits,
    totalKg: kilos,
    totalAmount
  }));
}, [
  purchase.kilos,
  purchase.ratePerKg,
  purchase.entries,
  purchase.thing,
  fromDate,
  toDate
]);


  const [debtForm, setDebtForm] = useState({
    name: "",
    address: "",
    type: "Farmer",
    amount: "",
    date: new Date().toISOString().split("T")[0], // ✅ ADD
    notes: ""
  });
 const toNumber = (v) => {
  if (v == null || v === "") return 0;

  const cleaned = String(v).replace(/,/g, "");
  const n = Number(cleaned);

  return Number.isFinite(n) ? n : 0;
};



  const filteredDebts = debts
    .filter(d => debtTypeFilter === "All" || d.type === debtTypeFilter)
    .filter(d =>
      d.name.toLowerCase().includes(debtSearch.toLowerCase()) ||
      d.address.toLowerCase().includes(debtSearch.toLowerCase())
    )
    .filter(d => debtSearchDate ? d.date === debtSearchDate : true)
    .filter(d => debtBrokerFilter ? d.brokerName === debtBrokerFilter : true) // ✅ ADDED
   .sort((a, b) =>
  (b.timestamp || 0) - (a.timestamp || 0) ||
  new Date(b.date) - new Date(a.date)
);



  const totalDebtAmount = filteredDebts.reduce(
    (sum, d) => sum + toNumber(d.amount),
    0
  );


  const handleDebtChange = (e) => {
    const { name, value } = e.target;
    setDebtForm(prev => ({ ...prev, [name]: value }));
  };



const [selectedDealerFolder, setSelectedDealerFolder] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    date: new Date().toISOString().split('T')[0],
    things: '',
    numberOfBags: '',
    kilos: '',
    pricePerKilo: '',
    totalAmount: '',
    pendingAmount: '',
    status: 'Incomplete',
    company: '',
    notes: "",
    brokerName: '',
    weighbridgeName: '',
  });

  // Firebase state
  const [db, setDb] = useState(null);
  const [firestoreFunctions, setFirestoreFunctions] = useState(null);
  const [searchDate, setSearchDate] = useState('');
  const [statementType, setStatementType] = useState("All");
  

  const generateStatement = () => {
    if (!fromDate) {
      alert("Please select From Date");
      return;
    }




    const clearStatementFilters = () => {
      setFromDate("");
      setToDate("");
      setStatusFilter("Completed");   // change to "All" if you want
      setStatementType("All");
      setStatementData([]);
    };


    const start = fromDate;
    const end = toDate || fromDate;

    const statusMatch = (status) => {
      if (statusFilter === "All") return true;
      if (statusFilter === "Completed") return status === "Completed";
      return status !== "Completed";
    };

  



    const mapRow = (r, type) => ({
      Date: r.date,
      Name: r.name,
      Address: r.address,
      Type: type,
      Status: r.status,
      Item: r.things,
      Kilos: r.kilos,
      Amount: r.totalAmount,
    });

    let data = [];

    if (statementType === "All" || statementType === "Farmer") {
      data.push(
        ...farmers
          .filter(r =>
            statusMatch(r.status) &&
            r.date >= start &&
            r.date <= end
          )
          .map(r => mapRow(r, "Farmer"))
      );
    }

    if (statementType === "All" || statementType === "Dealer") {
      data.push(
        ...dealers
          .filter(r =>
            statusMatch(r.status) &&
            r.date >= start &&
            r.date <= end
          )
          .map(r => mapRow(r, "Dealer"))
      );
    }

    setStatementData(data);
  };

  const clearStatementFilters = () => {
    setFromDate("");
    setToDate("");
    setStatusFilter("Completed"); // or "All"
    setStatementType("All");
    setStatementData([]);
  };

  const resetDebtForm = () => {
    setEditingDebt(null);
    setDebtForm({
      name: "",
      address: "",
      type: "Farmer",
      brokerName: "",
      amount: "",
      date: new Date().toISOString().split("T")[0],
      notes: ""
    });
  };

 const formatIndianNumber = (value) => {
  if (value === null || value === undefined || value === "") return "";

  const num = value.toString().replace(/,/g, "");
  const lastThree = num.slice(-3);
  const otherNumbers = num.slice(0, -3);

  if (otherNumbers !== "") {
    return (
      otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") +
      "," +
      lastThree
    );
  }

  return lastThree;
};

const unformatNumber = (value) =>
  value ? value.toString().replace(/,/g, "") : "";






  const downloadExcel = () => {
    if (statementData.length === 0) {
      alert("No data to export");
      return;
    }

    const ws = XLSX.utils.json_to_sheet(statementData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Statement");

    const buffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([buffer], { type: "application/octet-stream" });
    // All | Farmer | Dealer


    saveAs(blob, "Statement.xlsx");
  };

  useEffect(() => {
    if (!formData.name || !formData.address) return;

    const type = activeTab === "farmers" ? "Farmer" : "Dealer";

    const matchedDebt = debts.find(d =>
      d.type === type &&
      d.name.trim().toLowerCase() === formData.name.trim().toLowerCase() &&
      d.address.trim().toLowerCase() === formData.address.trim().toLowerCase()
    );


    if (matchedDebt) {
      setFormData(prev => ({
        ...prev,
        pendingAmount: matchedDebt.amount
      }));
    }
  }, [formData.name, formData.address, activeTab, debts]);


  // Check if user was previously authenticated
  useEffect(() => {
    const savedAuth = localStorage.getItem('keerthana_authenticated');
    if (savedAuth === 'true') {
      setIsAuthenticated(true);
      initFirebase();
    } else {
      setLoading(false);
    }
  }, []);

  const handleLogin = (e) => {
    e.preventDefault();
    setLoginError('');

    if (password === APP_PASSWORD) {
      setIsAuthenticated(true);
      localStorage.setItem('keerthana_authenticated', 'true');
      initFirebase();
    } else {
      setLoginError('Invalid password. Please try agai.');
      setPassword('');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('keerthana_authenticated');
    setPassword('');
  };

  const initFirebase = async () => {
    setLoading(true);
    setConnectionError(null);

    try {
      // Load Firebase modules
      const firebaseApp = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js');
      const firebaseFirestore = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');

      const app = firebaseApp.initializeApp(FIREBASE_CONFIG);
      const database = firebaseFirestore.getFirestore(app);

      // Store Firestore functions
      const functions = {
        collection: firebaseFirestore.collection,
        addDoc: firebaseFirestore.addDoc,
        getDocs: firebaseFirestore.getDocs,
        deleteDoc: firebaseFirestore.deleteDoc,
        updateDoc: firebaseFirestore.updateDoc,
        doc: firebaseFirestore.doc
      };

      setDb(database);
      setFirestoreFunctions(functions);

      // Try to fetch data to verify connection
      await loadData(database, functions);

      setFirebaseReady(true);
      setConnectionError(null);
    } catch (err) {
      console.error('Firebase initialization error:', err);

      let errorMessage = 'Failed to connect to Firebase.';

      if (err.message.includes('permission-denied') || err.message.includes('API has not been used')) {
        errorMessage = '⚠️ Firestore API is not enabled. Please enable it in Firebase Console.';
        setConnectionError('api-disabled');
      } else if (err.message.includes('network') || err.message.includes('fetch')) {
        errorMessage = '⚠️ Network error. Please check your internet connection.';
        setConnectionError('network');
      } else {
        errorMessage = `Error: ${err.message}`;
        setConnectionError('unknown');
      }

      setError(errorMessage);
      setFirebaseReady(false);
      setLoading(false);
    }
  };

  const items = [
    "பாசி",
    "உளுந்து",
    "சீவப்பு சோளம்",
    "நெட்டை சோளம்",
    "கம்பு",
    "எள்ளு",
    "மக்கா சோளம்",
    "கொ. முத்து",
    "பருத்தி ",
    "சூரியகாந்தி",
    "சிவப்பு வத்தல்",
    "வேப்ப முத்து",
    "வேப்பம் பழம்",
    "மல்லி",
    "குதிரைவாலி",
    "Others"
  ];

  const [showOthers, setShowOthers] = useState(false);
  const [customThing, setCustomThing] = useState("");

  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success" // success | error
  });
  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });

    setTimeout(() => {
      setToast({ show: false, message: "", type });
    }, 2500);
  };



  const handleThingSelect = (item) => {
    let selected = formData.things ? formData.things.split(",") : [];

    if (item === "Others") {
      if (showOthers) {
        // If Already selected → unselect
        setShowOthers(false);
        setCustomThing("");

        // Remove custom value from list
        const updated = selected.filter(
          (val) => !val || !val.trim() || items.includes(val)
        );

        setFormData({ ...formData, things: updated.join(",") });
      } else {
        // If not selected → select
        setShowOthers(true);
      }
      return;
    }

    // Normal items
    if (selected.includes(item)) {
      selected = selected.filter((i) => i !== item);
    } else {
      selected.push(item);
    }

    setFormData({ ...formData, things: selected.join(",") });
  };


  const handleCustomThing = (value) => {
    setCustomThing(value);

    let selected = formData.things ? formData.things.split(",") : [];

    // Remove old custom value (anything not in items list)
    selected = selected.filter((val) => items.includes(val));

    // If user typed something → add it
    if (value.trim() !== "") {
      selected.push(value.trim());
    }

    setFormData({ ...formData, things: selected.join(",") });
  };





  const loadData = async (database, functions) => {
  try {
    // ✅ Farmers
    const farmersSnapshot = await functions.getDocs(
      functions.collection(database, "farmers")
    );
    const farmersData = farmersSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    // ✅ Dealers
    const dealersSnapshot = await functions.getDocs(
      functions.collection(database, "dealers")
    );
    const dealersData = dealersSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    // ✅ Debts
    const debtsSnapshot = await functions.getDocs(
      functions.collection(database, "debts")
    );
    const debtsData = debtsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    // ✅ 🆕 Purchases (THIS WAS MISSING)
    const purchasesSnapshot = await functions.getDocs(
      functions.collection(database, "purchases")
    );
    const purchasesData = purchasesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    // ✅ Set all states
    setFarmers(farmersData);
    setDealers(dealersData);
    setDebts(debtsData);
    setPurchases(purchasesData); // 🔥 IMPORTANT

    setLoading(false);
  } catch (err) {
    console.error(err);
    throw err;
  }
};


  const saveToFirebase = async (type, data) => {
    if (!db || !firestoreFunctions) {
      alert('⚠️ Firebase is not connected. Please refresh the page or check the error message above.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const collectionName = type === 'farmer' ? 'farmers' : 'dealers';

      const docRef = await firestoreFunctions.addDoc(
        firestoreFunctions.collection(db, collectionName),
        {
          ...data,
          createdAt: new Date().toISOString(),
          timestamp: Date.now()
        }
      );

    const now = Date.now();

const newRecord = {
  ...data,
  id: docRef.id,
  createdAt: new Date().toISOString(),
  timestamp: now
};

if (type === 'farmer') {
  setFarmers(prev => [newRecord, ...prev]); // ✅ latest first
} else {
  setDealers(prev => [newRecord, ...prev]); // ✅ latest first
}


      alert('✅ Record saved successfully!');
      resetForm();
    } catch (err) {
      console.error('Error saving to Firebase:', err);

      let errorMsg = 'Failed to save record.';
      if (err.message.includes('permission-denied')) {
        errorMsg = 'Permission denied. Please check Firebase security rules.';
      } else if (err.message.includes('API has not been used')) {
        errorMsg = 'Firestore API not enabled. Please enable it in Firebase Console.';
      }

      setError(errorMsg);
      alert(`❌ ${errorMsg}\n\nError: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };



  const updateInFirebase = async (type, id, data) => {
    if (!db || !firestoreFunctions) return;

    const collectionName = type === "farmer" ? "farmers" : "dealers";

    // 1️⃣ Update Farmer / Dealer
    await firestoreFunctions.updateDoc(
      firestoreFunctions.doc(db, collectionName, id),
      {
        ...data,
        pendingAmount: toNumber(data.pendingAmount),
        updatedAt: new Date().toISOString()
      }
    );

    // 2️⃣ Update local state
    if (type === "farmer") {
      setFarmers(prev =>
        prev.map(f => f.id === id ? { ...f, ...data } : f)
      );
    } else {
      setDealers(prev =>
        prev.map(d => d.id === id ? { ...d, ...data } : d)
      );
    }

    // 3️⃣ 🔄 SYNC BACK TO DEBT
    if (data.debtId) {
      await firestoreFunctions.updateDoc(
        firestoreFunctions.doc(db, "debts", data.debtId),
        {
          amount: toNumber(data.pendingAmount),
          updatedAt: new Date().toISOString()
        }
      );

      setDebts(prev =>
        prev.map(d =>
          d.id === data.debtId
            ? { ...d, amount: toNumber(data.pendingAmount) }
            : d
        )
      );
    }

    alert("✅ Record updated successfully");
    cancelEdit();
  };


  const handleDebtSubmit = async (e) => {
    e.preventDefault();

    if (!debtForm.name || !debtForm.address || !debtForm.amount) {
      showToast("Name, Address & Amount required", "error");
      return;
    }

    const cleanAmount = toNumber(debtForm.amount);

    // ✏️ UPDATE DEBT
    if (editingDebt) {
      await firestoreFunctions.updateDoc(
        firestoreFunctions.doc(db, "debts", editingDebt.id),
        {
          ...debtForm,
          amount: cleanAmount,
          updatedAt: new Date().toISOString()
        }
      );

      // 🔄 UPDATE DEBT STATE
      setDebts(prev =>
        prev.map(d =>
          d.id === editingDebt.id
            ? { ...d, amount: cleanAmount }
            : d
        )
      );

      // 🔄 UPDATE ALL LINKED FARMERS
      setFarmers(prev =>
        prev.map(f =>
          f.debtId === editingDebt.id
            ? { ...f, pendingAmount: cleanAmount }
            : f
        )
      );

      // 🔄 UPDATE ALL LINKED DEALERS
      setDealers(prev =>
        prev.map(d =>
          d.debtId === editingDebt.id
            ? { ...d, pendingAmount: cleanAmount }
            : d
        )
      );

      showToast("✅ Debt updated");
      resetDebtForm();
      return;
    }

    // ➕ ADD DEBT
    const docRef = await firestoreFunctions.addDoc(
      firestoreFunctions.collection(db, "debts"),
      {
        ...debtForm,
        amount: cleanAmount,
        createdAt: new Date().toISOString()
      }
    );

    setDebts(prev => [
      { id: docRef.id, ...debtForm, amount: cleanAmount },
      ...prev
    ]);

    showToast("➕ Debt added");
    resetDebtForm();
  };



const handleOpenDealerFolder = (folder) => {
  setSelectedDealerFolder({
    name: folder.name,
    address: folder.address,
    company: folder.company,

    nameKey: (folder.name || "").trim().toLowerCase(),
    addressKey: (folder.address || "").trim().toLowerCase(),
    companyKey: (folder.company || "").trim().toLowerCase()
  });

  setShowAddForm(false);
  setEditingRecord(null);

  setSearchTerm("");
  setSearchDate("");
  setSearchBroker("");
};

const handleBackToDealers = () => {
  setSelectedDealerFolder(null);

  setShowAddForm(false);
  setEditingRecord(null);

  setSearchTerm("");
  setSearchDate("");
  setSearchBroker("");
};

const handleAddDealerRecord = () => {
  if (!selectedDealerFolder) return;

  setEditingRecord(null);

  setFormData({
    name: selectedDealerFolder.name,
    address: selectedDealerFolder.address,
    date: new Date().toISOString().split("T")[0],
    things: "",
    numberOfBags: "",
    kilos: "",
    pricePerKilo: "",
    totalAmount: "",
    pendingAmount: "",
    status: "Incomplete",
    company: selectedDealerFolder.company,
    notes: "",
    brokerName: "",
    weighbridgeName: ""
  });

  setShowAddForm(true);
};

 const handleSubmit = async () => {
  if (!formData.name || !formData.address) {
    alert("⚠️ Please fill Name and Address");
    return;
  }

  const recordType =
    activeTab === "farmers" ? "Farmer" : "Dealer";

  let updatedFormData = {
    ...formData,
    pendingAmount: toNumber(formData.pendingAmount)
  };

  // KEEP DEALER DETAILS SAME AS OPENED FOLDER
  if (
    activeTab === "dealers" &&
    selectedDealerFolder &&
    !editingRecord
  ) {
    updatedFormData.name = selectedDealerFolder.name;
    updatedFormData.address = selectedDealerFolder.address;
    updatedFormData.company = selectedDealerFolder.company;
  }

  // FIND MATCHING DEBT
  const matchedDebt = debts.find(d =>
    d.type === recordType &&
    (d.address || "").trim().toLowerCase() ===
      updatedFormData.address.trim().toLowerCase()
  );

  // LINK DEBT
  if (matchedDebt) {
    updatedFormData.pendingAmount = toNumber(matchedDebt.amount);
    updatedFormData.debtId = matchedDebt.id;
    updatedFormData.brokerName = matchedDebt.brokerName || "";
  }

  // EDIT EXISTING RECORD
  if (editingRecord) {
    const type =
      activeTab === "farmers" ? "farmer" : "dealer";

    await updateInFirebase(
      type,
      editingRecord.id,
      updatedFormData
    );

    return;
  }

  // ADD NEW RECORD
  if (activeTab === "farmers") {
    await saveToFirebase("farmer", updatedFormData);
  } else {
    await saveToFirebase("dealer", updatedFormData);
  }
};


  const clean = (str) => {
    if (!str) return "";
    return str.trim();
  };

  let allBrokerNames = [];

  if (activeTab === "farmers") {
    allBrokerNames = [
      ...new Set(
        farmers
          .map(f => clean(f.brokerName))
          .filter(b => b !== "")
      )
    ];
  } else if (activeTab === "dealers") {
    allBrokerNames = [
      ...new Set(
        dealers
          .map(d => clean(d.brokerName))
          .filter(b => b !== "")
      )
    ];
  }



  const [searchBroker, setSearchBroker] = useState("");

  const updateDebt = async (id, data) => {
    await firestoreFunctions.updateDoc(
      firestoreFunctions.doc(db, "debts", id),
      data
    );

    setDebts(debts.map(d => d.id === id ? { ...d, ...data } : d));
  };

  const handleDebtEdit = (debt) => {
    setEditingDebt(debt);
    setDebtForm({
      name: debt.name,
      address: debt.address,
      type: debt.type,
      brokerName: debt.brokerName || "",   // ✅
      amount: String(debt.amount),
      date: debt.date,
      notes: debt.notes || ""
    });
  };


  const handleDebtDelete = async (id) => {
    if (!window.confirm("Delete this debt?")) return;

    await firestoreFunctions.deleteDoc(
      firestoreFunctions.doc(db, "debts", id)
    );

    setDebts(debts.filter(d => d.id !== id));
    showToast("🗑️ Debt deleted");
  };





  const handleEdit = (record) => {
    setSearchTerm('');
    setSearchDate('');
    setEditingRecord(record);
    setFormData({
      name: record.name || '',
      address: record.address || '',
      date: record.date || new Date().toISOString().split('T')[0],
      things: record.things || '',
      numberOfBags: record.numberOfBags || '',
      kilos: record.kilos || '',
      pricePerKilo: record.pricePerKilo || '',
      totalAmount: record.totalAmount || '',
      pendingAmount: record.pendingAmount || '',
      status: record.status || 'Incomplete',
      company: record.company || '',
      notes: record.notes || "",
      brokerName: record.brokerName || "",
      weighbridgeName: record.weighbridgeName || ""

    });
    setShowAddForm(true);
  };

  const cancelEdit = () => {
    setEditingRecord(null);
    resetForm();
  };

  const handleDelete = async (id, type) => {
    if (!db || !firestoreFunctions) {
      alert('⚠️ Firebase is not connected. Please refresh the page.');
      return;
    }

    if (!window.confirm('Are you sure you want to delete this record from Firebase?')) {
      return;
    }

    try {
      const collectionName = type === 'farmer' ? 'farmers' : 'dealers';
      await firestoreFunctions.deleteDoc(firestoreFunctions.doc(db, collectionName, id));

      if (type === 'farmer') {
        setFarmers(farmers.filter(f => f.id !== id));
      } else {
        setDealers(dealers.filter(d => d.id !== id));
      }

      alert('✅ Record deleted successfully!');
    } catch (err) {
      console.error('Error deleting:', err);
      alert(`❌ Failed to delete: ${err.message}`);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      address: '',
      date: new Date().toISOString().split('T')[0],
      things: '',
      numberOfBags: '',
      kilos: '',
      pricePerKilo: '',
      totalAmount: '',
      pendingAmount: '',
      status: 'Incomplete',
      company: ''
    });
    setShowAddForm(false);
    setEditingRecord(null);
  };

  const printRecord = (record) => {

    const header = `<b>         
  கீர்த்தனா டிரேடர்ஸ்   
  1-6A, Police Station Road, 
  Pudur - 628905     
  📞 9442355882 , 8778367316 
  ------------------------------------------------
  </b>`;

    const getWidth = (text) => {
      let width = 0;
      for (let ch of text) {
        width += ch.charCodeAt(0) > 256 ? 2 : 1;
      }
      return width;
    };

    const COLON_COLUMN = 2;

    const makeLine = (label, value) => {
      const labelWidth = getWidth(label);
      let spaces = COLON_COLUMN - labelWidth;
      if (spaces < 1) spaces = 1;

      return `<span style="font-weight:700;">${label}</span>${" ".repeat(spaces)}: <span style="font-weight:700;">${value}</span>\n`;
    };

    const formatIndianDate = (dateStr) => {
      if (!dateStr) return "";
      const [year, month, day] = dateStr.split("-");
      return `${day}-${month}-${year}`;
    };

    let priceText = (record.pricePerKilo || "")
      .replace(/[\r\n]/g, "")   // remove hidden newlines
      .replace(/\s+/g, " ")     // remove unwanted spaces
      .trim();

    const formatThingsLine = (things) => {
      if (!things) return `<b>பொருள் : -\n</b>`;

      // single item → same line
      if (!things.includes(",")) {
        return `<b>பொருள் : ${things}\n</b>`;
      }

      // multiple items → next line, indented
      return `<b>பொருள் :\n     ${things}\n</b>`;
    };




    const thingsLine = formatThingsLine(record.things);

    const text = `${header}
 ${makeLine("பெயர்", record.name)}
 ${makeLine("முகவரி", record.address)}
 ${makeLine("தேதி", formatIndianDate(record.date))}
 ${thingsLine}
 ${record.numberOfBags ? makeLine("பை எண்ணிக்கை", record.numberOfBags) : ""}
 ${makeLine("எடை", record.kilos || "-")}
 ${record.pricePerKilo ? (
        priceText.includes(",")
          ? `<b>ஒரு குவிண்டால் விலை :\n    ${priceText.replace(/,/g, ",\n    ")}\n</b>`
          : `<b>ஒரு குவிண்டால் விலை : ${priceText}\n</b>`
      ) : ""}
 ${makeLine("மொத்த தொகை", "₹ " + formatIndianNumber(record.totalAmount))}
 ${makeLine("நிலுவை தொகை", "₹ " + formatIndianNumber(record.pendingAmount))}

 ${makeLine("Status", record.status)}
 ${record.company ? makeLine("Company", record.company) : ""}
 ${record.brokerName ? makeLine("தரகர் பெயர்", record.brokerName) : ""}
 ${record.weighbridgeName ? makeLine("Weighbridge Name", record.weighbridgeName) : ""}
 ${record.notes ? makeLine("Notes", record.notes) : ""}
  ------------------------------------------------
    <b> நன்றி! மீண்டும் வருக </b>
  `;

    const win = window.open("", "", "fullscreen=yes");
    win.document.write(`
    <pre style="font-size:14px; font-family:monospace; white-space:pre; margin:0; padding:0;">
${text}
    </pre>
    <script>window.onload = () => window.print();</script>
  `);
    win.document.close();
  };


  const filteredFarmers = farmers
    .filter(f => {
      const matchesText =
        f.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        f.address.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesDate = searchDate ? f.date === searchDate : true;

      const matchesBroker = searchBroker ? f.brokerName === searchBroker : true;

      return matchesText && matchesDate && matchesBroker;
    })
   .sort((a, b) =>
  (b.timestamp || 0) - (a.timestamp || 0) ||
  new Date(b.date) - new Date(a.date)
);



 const filteredDealers = dealers
  .filter(d => {
    const search = (searchTerm || "").toLowerCase();

    const matchesText =
      (d.name || "").toLowerCase().includes(search) ||
      (d.address || "").toLowerCase().includes(search) ||
      (d.company || "").toLowerCase().includes(search);

    const matchesDate = searchDate ? d.date === searchDate : true;

    const matchesBroker = searchBroker
      ? d.brokerName === searchBroker
      : true;

    return matchesText && matchesDate && matchesBroker;
  })
  .sort((a, b) =>
    (b.timestamp || 0) - (a.timestamp || 0) ||
    new Date(b.date || 0) - new Date(a.date || 0)
  );

// GROUP DEALERS BY NAME + ADDRESS + COMPANY
const dealerFolderGroups = Object.values(
  filteredDealers.reduce((groups, record) => {
    const nameKey = (record.name || "").trim().toLowerCase();
    const addressKey = (record.address || "").trim().toLowerCase();
    const companyKey = (record.company || "").trim().toLowerCase();

    const key = JSON.stringify([
      nameKey,
      addressKey,
      companyKey
    ]);

    if (!groups[key]) {
      groups[key] = {
        key,
        name: record.name || "",
        address: record.address || "",
        company: record.company || "",
        records: []
      };
    }

    groups[key].records.push(record);

    return groups;
  }, {})
);

// SORT RECORDS INSIDE EACH FOLDER: OLDEST FIRST
dealerFolderGroups.forEach(folder => {
  folder.records.sort((a, b) =>
    new Date(a.date || 0) - new Date(b.date || 0) ||
    (a.timestamp || 0) - (b.timestamp || 0)
  );
});

// GET RECORDS FOR THE OPENED FOLDER
const selectedDealerRecords = selectedDealerFolder
  ? dealers
      .filter(record =>
        (record.name || "").trim().toLowerCase() ===
          selectedDealerFolder.nameKey &&
        (record.address || "").trim().toLowerCase() ===
          selectedDealerFolder.addressKey &&
        (record.company || "").trim().toLowerCase() ===
          selectedDealerFolder.companyKey
      )
      .filter(record => {
        const search = (searchTerm || "").toLowerCase();

        const matchesText =
          (record.name || "").toLowerCase().includes(search) ||
          (record.address || "").toLowerCase().includes(search) ||
          (record.company || "").toLowerCase().includes(search);

        const matchesDate = searchDate
          ? record.date === searchDate
          : true;

        const matchesBroker = searchBroker
          ? record.brokerName === searchBroker
          : true;

        return matchesText && matchesDate && matchesBroker;
      })
      .sort((a, b) =>
        new Date(a.date || 0) - new Date(b.date || 0) ||
        (a.timestamp || 0) - (b.timestamp || 0)
      )
  : [];



  // Login Screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <div className="text-white font-bold text-2xl">KT</div>
            </div>
            <h1 className="text-3xl font-bold text-gray-800">KEERTHANA TRADERS</h1>
            <p className="text-gray-600 mt-2">Enter password to access the system</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <div className="relative">
                <Lock className="absolute left-3 top-3 text-gray-400" size={20} />
                <input
                  type="password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600 focus:border-transparent text-lg"
                  required
                />
              </div>
              {loginError && (
                <p className="text-red-600 text-sm mt-2 flex items-center">
                  <AlertCircle size={16} className="mr-1" />
                  {loginError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 transition font-semibold text-lg"
            >
              🔐 Login
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-gray-500">
            <p>Secure access required</p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center">
        <div className="text-center">
          <Loader className="animate-spin text-green-600 mx-auto mb-4" size={48} />
          <p className="text-gray-600 text-lg">Loading application...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50">
      {toast.show && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-2 rounded-lg shadow-lg text-white
          ${toast.type === "success" ? "bg-green-600" : "bg-red-600"}
        `}
        >
          {toast.message}
        </div>
      )}
      {/* Header */}
      <header className="bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-lg">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                <div className="text-green-600 font-bold text-2xl">KT</div>
              </div>
              <div>
                <h1 className="text-4xl font-bold">கீர்த்தனா டிரேடர்ஸ்</h1>
                <p className="text-green-100 text-sm">நவதானிய வியாபாரம்</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="bg-white text-green-600 px-4 py-2 rounded-lg hover:bg-green-50 transition font-medium flex items-center space-x-2"
            >
              <Lock size={16} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Connection Error Alert */}
      {connectionError === 'api-disabled' && (
        <div className="container mx-auto px-4 pt-4">
          <div className="bg-orange-50 border-l-4 border-orange-500 p-6 rounded-lg shadow-md">
            <div className="flex items-start">
              <AlertCircle className="text-orange-500 mr-3 mt-1 flex-shrink-0" size={24} />
              <div className="flex-1">
                <h3 className="text-orange-800 font-bold text-lg mb-2">⚠️ Firestore API Not Enabled</h3>
                <p className="text-orange-700 mb-3">
                  The Cloud Firestore API needs to be enabled for your Firebase project. Please follow these steps:
                </p>
                <ol className="text-orange-700 space-y-2 mb-4 ml-4 list-decimal">
                  <li>
                    Click this link:
                    <a
                      href="https://console.developers.google.com/apis/api/firestore.googleapis.com/overview?project=pradeepcheck-2c7a5"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-medium"
                    >
                      Enable Firestore API
                    </a>
                  </li>

                  <li>Click the "ENABLE" button</li>

                  <li>
                    Go to
                    <a
                      href="https://console.firebase.google.com/project/pradeepcheck-2c7a5/firestore"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-medium"
                    >
                      Firebase Console
                    </a>
                  </li>

                  <li>Create a Firestore Database (Production mode)</li>

                  <li>Configure Firestore Rules and publish</li>

                  <li>Wait 1–2 minutes, then click the "Retry Connection" button below</li>
                </ol>

                <button
                  onClick={initFirebase}
                  className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg transition"
                >
                  <RefreshCw size={16} />
                  Retry Connection
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* General Error Alert */}
      {error && connectionError !== 'api-disabled' && (
        <div className="container mx-auto px-4 pt-4">
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <AlertCircle className="text-red-500 mr-3" size={24} />
                <div>
                  <p className="text-red-800 font-medium">Error</p>
                  <p className="text-red-600 text-sm">{error}</p>
                </div>
              </div>
              <button
                onClick={initFirebase}
                className="ml-4 flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded text-sm"
              >
                <RefreshCw size={14} />
                Retry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="bg-white shadow-md sticky top-0 z-10">
        <div className="container mx-auto px-4">
          <div className="flex justify-center space-x-1">
            {[
              { id: 'home', label: 'Home', icon: Home },
              { id: 'farmers', label: 'Farmer', icon: Users },
              { id: 'dealers', label: 'Dealer', icon: Store },
              { id: "debts", label: "Debts", icon: FileText },
              { id: 'purchase', label: 'கொள்முதல்', icon: FileText }


            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setShowAddForm(false); setEditingRecord(null); }}
                className={`flex items-center space-x-2 px-8 py-4 border-b-2 transition ${activeTab === tab.id
                  ? 'border-green-600 text-green-600 bg-green-50'
                  : 'border-transparent text-gray-600 hover:text-green-600 hover:bg-green-50'
                  }`}
              >
                <tab.icon size={20} />
                <span className="font-medium text-lg">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {activeTab === 'home' && (
          <div className="bg-white p-6 rounded-xl shadow space-y-4">

            <h2 className="text-2xl font-bold">📑 Statement</h2>

            {/* Status Filter */}
            <div className="flex gap-3">
              {["Completed", "Incompleted", "All"].map(s => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-4 py-1 rounded-full border
            ${statusFilter === s
                      ? "bg-blue-600 text-white"
                      : "bg-white text-gray-700"}`}
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Farmer / Dealer Filter */}
            <div className="flex gap-3">
              {["All", "Farmer", "Dealer"].map(t => (
                <button
                  key={t}
                  onClick={() => setStatementType(t)}
                  className={`px-4 py-1 rounded-full border
        ${statementType === t
                      ? "bg-purple-600 text-white"
                      : "bg-white text-gray-700"}`}
                >
                  {t}
                </button>
              ))}
            </div>


            {/* Date Inputs */}
            <div className="flex gap-4">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="border px-3 py-2 rounded"
              />

              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="border px-3 py-2 rounded"
              />

              <div className="flex gap-3">
                <button
                  onClick={generateStatement}
                  className="bg-blue-600 text-white px-4 py-2 rounded"
                >
                  Enter
                </button>

                <button
                  onClick={clearStatementFilters}
                  className="bg-gray-400 text-white px-4 py-2 rounded hover:bg-gray-500"
                >
                  Clear
                </button>
              </div>

            </div>

            {/* Statement Table */}
            {statementData.length > 0 && (
              <>
                <div className="overflow-auto border rounded">
                  <table className="w-full border-collapse">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="border p-2">Date</th>
                        <th className="border p-2">Name</th>
                        <th className="border p-2">Type</th>
                        <th className="border p-2">Status</th>
                        <th className="border p-2">Item</th>
                        <th className="border p-2">Kilos</th>
                        <th className="border p-2">Amount</th>
                        <th className="border p-2">Address</th>
                      </tr>
                    </thead>
                    <tbody>
                      {statementData.map((r, i) => (
                        <tr key={i}>
                          <td className="border p-2">{r.Date}</td>
                          <td className="border p-2">{r.Name}</td>
                          <td className="border p-2">{r.Type}</td>
                          <td className="border p-2">{r.Status}</td>
                          <td className="border p-2">{r.Item}</td>
                          <td className="border p-2">{r.Kilos}</td>
                          <td className="border p-2">₹{r.Amount}</td>
                          <td className="border p-2">{r.Address}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <button
                  onClick={downloadExcel}
                  className="bg-green-600 text-white px-4 py-2 rounded"
                >
                  ⬇ Download Excel
                </button>
              </>
            )}
          </div>
        )}

        {activeTab === "debts" && (
          <div className="bg-white p-6 rounded-xl shadow space-y-6">

            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-orange-600">
                💰 நிலுவை தொகை
              </h2>

              <button
                onClick={() => setShowDebtStatement(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                📄 Debt Statement
              </button>
            </div>


            {/* ➕ ADD / EDIT DEBT FORM */}
            <form
              onSubmit={handleDebtSubmit}
              className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-orange-50 p-4 rounded"
            >
              <input
                name="name"
                placeholder="பெயர்"
                value={debtForm.name}
                onChange={handleDebtChange}
                className="border p-2 rounded"
              />

              <input
                name="address"
                placeholder="முகவரி"
                value={debtForm.address}
                onChange={handleDebtChange}
                className="border p-2 rounded"
              />

              <input
                type="date"
                name="date"
                value={debtForm.date}
                onChange={handleDebtChange}
                className="border p-2 rounded"
              />

              <select
                name="type"
                value={debtForm.type}
                onChange={handleDebtChange}
                className="border p-2 rounded"
              >
                <option value="Farmer">Farmer</option>
                <option value="Dealer">Dealer</option>
              </select>

             <input
  type="text"
  name="amount"
  value={debtForm.amount}
  onChange={(e) => {
    const raw = unformatNumber(e.target.value);
    if (/^\d*$/.test(raw)) {
      setDebtForm({ ...debtForm, amount: raw });
    }
  }}
  onBlur={() => {
    setDebtForm(prev => ({
      ...prev,
      amount: formatIndianNumber(prev.amount)
    }));
  }}
  onFocus={() => {
    setDebtForm(prev => ({
      ...prev,
      amount: unformatNumber(prev.amount)
    }));
  }}
  placeholder="தொகை"
  className="border p-2 rounded"
/>




              <input
                name="brokerName"
                placeholder="Broker Name"
                value={debtForm.brokerName}
                onChange={handleDebtChange}
                className="border p-2 rounded"
              />


              <input
                name="notes"
                placeholder="குறிப்பு"
                value={debtForm.notes}
                onChange={handleDebtChange}
                className="border p-2 rounded col-span-full"
              />

              <div className="col-span-full flex gap-3">
                <button
                  type="submit"
                  className="bg-green-600 text-white py-2 rounded flex-1"
                >
                  {editingDebt ? "💾 Update Debt" : "➕ Add Debt"}
                </button>

                <button
                  type="button"
                  onClick={resetDebtForm}
                  className="bg-gray-400 text-white py-2 rounded flex-1"
                >
                  🔄 Reset
                </button>
              </div>
            </form>

            {/* 🔍 COMPACT SEARCH BAR (SEARCH + DATE + TYPE + CLEAR) */}
            <div className="flex items-center gap-2 border border-gray-300 rounded-lg bg-white px-3 py-2 w-full">

              <input
                type="text"
                placeholder="Search name / address"
                value={debtSearch}
                onChange={(e) => setDebtSearch(e.target.value)}
                className="flex-1 outline-none text-sm"
              />

              <input
                type="date"
                value={debtSearchDate}
                onChange={(e) => setDebtSearchDate(e.target.value)}
                className="border rounded px-2 py-1 text-sm"
              />

              <select
                value={debtTypeFilter}
                onChange={(e) => setDebtTypeFilter(e.target.value)}
                className="border rounded px-2 py-1 text-sm"
              >
                <option value="All">All</option>
                <option value="Farmer">Farmer</option>
                <option value="Dealer">Dealer</option>
              </select>

              <select
                value={debtBrokerFilter}
                onChange={(e) => setDebtBrokerFilter(e.target.value)}
                className="border rounded px-2 py-1 text-sm"
              >
                <option value="">All Brokers</option>
                {[...new Set(debts.map(d => d.brokerName).filter(Boolean))].map((b, i) => (
                  <option key={i} value={b}>{b}</option>
                ))}
              </select>


              <button
                onClick={() => {
                  setDebtSearch("");
                  setDebtSearchDate("");
                  setDebtTypeFilter("All");
                  setDebtBrokerFilter(""); // ✅ RESET
                }}
                className="text-sm text-red-600 hover:underline"
              >
                Clear
              </button>

            </div>

            {/* 📋 DEBT LIST */}
            {filteredDebts.length === 0 ? (
              <p className="text-gray-500 text-center">No debts found</p>
            ) : (
              filteredDebts.map(d => (
                <div
                  key={d.id}
                  className="border p-4 rounded-lg bg-white flex justify-between items-start"
                >
                  <div>
                    <p className="font-bold">{d.name} ({d.type})</p>
                    <p className="text-sm">{d.address}</p>
                    <p className="text-xs text-gray-500">Date: {d.date}</p>
                    <p className="text-red-600 font-bold">₹ {d.amount}</p>
                    {d.notes && <p className="text-sm">📝 {d.notes}</p>}
                    <p className="text-xs text-gray-500">Status: {d.status}</p>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setViewDebt(d)}
                      className="text-green-600 hover:text-green-800"
                      title="View"
                    >
                      👁️
                    </button>

                    <button
                      onClick={() => handleDebtEdit(d)}
                      className="text-blue-600 hover:text-blue-800"
                      title="Edit"
                    >
                      ✏️
                    </button>

                    <button
                      onClick={() => handleDebtDelete(d.id)}
                      className="text-red-600 hover:text-red-800"
                      title="Delete"
                    >
                      🗑️
                    </button>
                  </div>

                </div>
              ))
            )}
            {viewDebt && (
              <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
                <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
                  <h3 className="text-xl font-bold mb-4 text-orange-600">
                    💰 Debt Details
                  </h3>

                  <div className="space-y-2 text-sm">
                    <p><b>Name:</b> {viewDebt.name}</p>
                    <p><b>Address:</b> {viewDebt.address}</p>
                    <p><b>Type:</b> {viewDebt.type}</p>
                    <p><b>Date:</b> {viewDebt.date}</p>
                    <p className="text-red-600 font-bold">
                      Amount: ₹{viewDebt.amount}
                    </p>
                    <p><b>Status:</b> {viewDebt.status}</p>
                    {viewDebt.notes && <p><b>Notes:</b> {viewDebt.notes}</p>}
                  </div>

                  <button
                    onClick={() => setViewDebt(null)}
                    className="mt-5 w-full bg-gray-600 text-white py-2 rounded"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}

          </div>
        )}
        {(activeTab === 'farmers' || activeTab === 'dealers') && (
          <div className="space-y-6">
            <div className="flex justify-between items-center gap-3">

              {/* SEARCH BAR WITH BROKER + DATE */}
              <div className="flex items-center gap-3 w-full max-w-3xl border border-gray-300 rounded-xl bg-white px-3">

                {/* Search Icon */}
                <Search className="text-gray-400" size={20} />

                {/* Search Input */}
                <input
                  type="text"
                  placeholder={`Search ${activeTab}...`}
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setShowAddForm(false);
                    setEditingRecord(null);
                  }}
                  className="flex-1 py-3 text-base outline-none focus:border-gray-300"

                />

                {/* Broker Dropdown with Clear Option */}
                {allBrokerNames.length > 0 && (
                  <select
                    value={searchBroker}
                    onChange={(e) => {
                      setSearchBroker(e.target.value); // "" clears the filter
                      setShowAddForm(false);
                      setEditingRecord(null);
                    }}
                    className="border border-gray-300 rounded-md bg-white text-sm px-2 py-2"
                  >
                    {/* Clear Filter Option */}
                    <option value="">All Brokers</option>

                    {/* Real Brokers */}
                    {allBrokerNames.map((b, idx) => (
                      <option key={idx} value={b}>{b}</option>
                    ))}
                  </select>
                )}



                {/* Date Input */}
                <input
                  type="date"
                  value={searchDate}
                  onChange={(e) => {
                    setSearchDate(e.target.value);
                    setShowAddForm(false);
                    setEditingRecord(null);
                  }}
                  className="border border-gray-300 rounded-md bg-white text-sm px-2 py-2 w-[120px]"
                />
              </div>



              {/* ADD BUTTON – keep exactly as before */}
              <button
  onClick={() => {
    if (activeTab === "dealers" && selectedDealerFolder) {
      handleAddDealerRecord();
    } else {
      setEditingRecord(null);
      resetForm();
      setShowAddForm(true);
    }
  }}
  disabled={saving || !firebaseReady}
  className={`flex items-center space-x-2 ${
    activeTab === "farmers"
      ? "bg-blue-600 hover:bg-blue-700"
      : "bg-purple-600 hover:bg-purple-700"
  } text-white px-6 py-3 rounded-lg transition shadow-lg disabled:opacity-50 disabled:cursor-not-allowed`}
>
  <Plus size={20} />

  <span>
    {activeTab === "farmers"
      ? "Add Farmer"
      : selectedDealerFolder
        ? `Add to ${selectedDealerFolder.name}`
        : "Add Dealer"}
  </span>
</button>
            </div>


{/* DEALER FOLDERS */}
{activeTab === "dealers" && !selectedDealerFolder && (
  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">

    {dealerFolderGroups.map(folder => (
      <button
        key={folder.key}
        type="button"
        onClick={() => handleOpenDealerFolder(folder)}
        className="bg-white rounded-xl shadow-lg p-5 text-left hover:shadow-xl border border-gray-200 transition"
      >
        <div className="flex items-center gap-3 mb-3">
          <Store size={28} className="text-purple-600" />

          <h3 className="text-lg font-bold text-gray-800">
            {folder.name}
          </h3>
        </div>

        <p className="text-gray-600 text-sm">
          Address: {folder.address || "-"}
        </p>

        <p className="text-gray-600 text-sm">
          Company: {folder.company || "-"}
        </p>

        {/* <div className="mt-3 space-y-1">
          {folder.records.slice(0, 4).map(record => (
            <p
              key={record.id}
              className="text-sm text-gray-700"
            >
              **{record.date || "-"}** — பொருள்: {record.things || "-"}
            </p>
          ))}
        </div> */}

        {folder.records.length > 4 && (
          <p className="text-xs text-gray-500 mt-2">
            +{folder.records.length - 4} more records
          </p>
        )}

        <p className="text-purple-600 text-sm font-semibold mt-3">
          {folder.records.length} Records · Open Folder →
        </p>
      </button>
    ))}

  </div>
)}

{/* OPENED DEALER FOLDER */}
{activeTab === "dealers" && selectedDealerFolder && (
  <div className="bg-white rounded-xl shadow-lg p-5 mb-4">

    <button
      type="button"
      onClick={handleBackToDealers}
      className="text-purple-700 font-semibold mb-3"
    >
      ← Back to Dealers
    </button>

    <h2 className="text-xl font-bold text-gray-800">
      {selectedDealerFolder.name}
    </h2>

    <p className="text-gray-600 text-sm">
      {selectedDealerFolder.address}
    </p>

    <p className="text-gray-600 text-sm">
      Company: {selectedDealerFolder.company || "-"}
    </p>

    <p className="text-gray-500 text-sm mt-2">
      {selectedDealerRecords.length} Records · Oldest first
    </p>

  </div>
)}
            {(showAddForm || editingRecord) && searchTerm === "" && (
              <div className="bg-white rounded-xl shadow-lg p-6 border-2 border-green-600">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-2xl font-bold text-gray-800">
                   {editingRecord
  ? "Edit Record"
  : activeTab === "dealers" && selectedDealerFolder
    ? `Add Record - ${selectedDealerFolder.name}`
    : `Add New ${activeTab === "farmers" ? "Farmer" : "Dealer"}`}
                  </h3>
                  {editingRecord && (
                    <button
                      onClick={cancelEdit}
                      className="text-gray-500 hover:text-gray-700 p-1 rounded"
                    >
                      <X size={24} />
                    </button>
                  )}
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="பெயர்* (Required)"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600"
                    required
                    readOnly={activeTab === "dealers" && !!selectedDealerFolder && !editingRecord}
                  />
                  <input
                    type="text"
                    placeholder="முகவரி* (Required)"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600"
                    required
                    readOnly={activeTab === "dealers" && !!selectedDealerFolder && !editingRecord}
                  />
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600"
                  />
                  <div className="col-span-2 space-y-2">

                    <label className="font-medium">பொருள்</label>

                    {/* Checkbox List */}
                    <div className="grid grid-cols-2 gap-2">
                      {items.map((item, idx) => (
                        <label key={idx} className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={
                              formData.things.split(",").includes(item) ||
                              (item === "Others" && showOthers)
                            }
                            onChange={() => handleThingSelect(item)}
                          />
                          {item}
                        </label>
                      ))}
                    </div>

                    {/* Others Input */}
                    {showOthers && (
                      <input
                        type="text"
                        placeholder="Enter custom item"
                        value={customThing}
                        onChange={(e) => handleCustomThing(e.target.value)}
                        className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600 w-full"
                      />
                    )}

                    {/* Show final comma-separated */}
                    <input
                      type="text"
                      value={formData.things}
                      readOnly
                      className="px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                    />
                  </div>

                  <input
                    type="text"
                    placeholder="பை எண்ணிக்கை"
                    value={formData.numberOfBags}
                    onChange={(e) => setFormData({ ...formData, numberOfBags: e.target.value })}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600"
                  />

                  {activeTab === 'dealers' && (
                    <input
                      type="text"
                      placeholder="Company"
                      value={formData.company}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600"
                      readOnly={activeTab === "dealers" && !!selectedDealerFolder && !editingRecord}
                    />
                  )}
                  <input
                    type="text"
                    placeholder="எடை"
                    value={formData.kilos}
                    onChange={(e) => setFormData({ ...formData, kilos: e.target.value })}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600"
                  />
                  <input
                    type="text"
                    placeholder="ஒரு குவிண்டால் விலை (₹)"
                    value={formData.pricePerKilo}
                    onChange={(e) => setFormData({ ...formData, pricePerKilo: e.target.value })}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600"
                  />
                 <input
  type="text"
  name="totalAmount"
  value={formData.totalAmount}
  onChange={(e) => {
    const raw = unformatNumber(e.target.value);
    if (/^\d*$/.test(raw)) {
      setFormData({ ...formData, totalAmount: raw });
    }
  }}
  onBlur={() => {
    setFormData(prev => ({
      ...prev,
      totalAmount: formatIndianNumber(prev.totalAmount)
    }));
  }}
  onFocus={() => {
    setFormData(prev => ({
      ...prev,
      totalAmount: unformatNumber(prev.totalAmount)
    }));
  }}
  placeholder="மொத்த தொகை"
  className="border p-2 rounded"
/>


                 <input
  type="text"
  name="pendingAmount"
  value={formData.pendingAmount}
  onChange={(e) => {
    const raw = unformatNumber(e.target.value);
    if (/^\d*$/.test(raw)) {
      setFormData({ ...formData, pendingAmount: raw });
    }
  }}
  onBlur={() => {
    setFormData(prev => ({
      ...prev,
      pendingAmount: formatIndianNumber(prev.pendingAmount)
    }));
  }}
  onFocus={() => {
    setFormData(prev => ({
      ...prev,
      pendingAmount: unformatNumber(prev.pendingAmount)
    }));
  }}
  placeholder="நிலுவை தொகை"
  className="border p-2 rounded"
/>


                  <input
                    type="text"
                    placeholder="தரகர் பெயர்(Optional)"
                    value={formData.brokerName}
                    onChange={(e) => setFormData({ ...formData, brokerName: e.target.value })}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600"
                  />

                  <input
                    type="text"
                    placeholder="Weighbridge Name (Optional)"
                    value={formData.weighbridgeName}
                    onChange={(e) =>
                      setFormData({ ...formData, weighbridgeName: e.target.value })
                    }
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600"
                  />
                  <textarea
                    placeholder="Notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600 col-span-2 h-24"
                  />

                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600"
                  >
                    <option value="Incomplete">Incomplete</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
                <div className="flex space-x-3 mt-6">
                  <button
                    onClick={handleSubmit}
                    disabled={saving || !firebaseReady}
                    className="flex-1 bg-green-600 text-white px-4 py-3 rounded-lg hover:bg-green-700 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                  >
                    {saving ? (
                      <>
                        <Loader className="animate-spin mr-2" size={20} />
                        {editingRecord ? 'Updating...' : 'Saving to Firebase...'}
                      </>
                    ) : (
                      editingRecord ? '💾 Update Record' : '💾 Save to Firebase'
                    )}
                  </button>
                  <button
                    onClick={resetForm}
                    disabled={saving}
                    className="flex-1 bg-gray-300 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-400 transition font-medium disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

           <div className="grid gap-4">

  {(activeTab === "farmers"
    ? filteredFarmers
    : selectedDealerFolder
      ? selectedDealerRecords
      : []
  ).map(record => (
                <div key={record.id} className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition">
                  <div className="flex justify-between items-start">
                    <div className="flex-1 grid md:grid-cols-3 gap-4">
                      <div>
                        <h3 className="text-xl font-bold text-gray-800 mb-1">{record.name}</h3>
                        <p className="text-gray-600 text-sm">{record.address}</p>
                        <p className="text-gray-500 text-sm mt-1">Date: {record.date}</p>
                      </div>
                      <div>
                        <p className="text-gray-600"><span className="font-medium">பொருள்:</span> {record.things || '-'}</p>
                        {record.numberOfBags && <p className="text-gray-600"><span className="font-medium">பை எண்ணிக்கை:</span> {record.numberOfBags}</p>}
                        {record.company && <p className="text-gray-600"><span className="font-medium">Company:</span> {record.company}</p>}
                        {record.brokerName && (
                          <p className="text-gray-600"><span className="font-medium">தரகர்:</span> {record.brokerName}</p>
                        )}

                        {record.weighbridgeName && (
                          <p className="text-gray-600"><span className="font-medium">Weighbridge:</span> {record.weighbridgeName}</p>
                        )}

                        <p className="text-gray-600"><span className="font-medium">எடை:</span> {record.kilos || '-'}</p>
                        {record.pricePerKilo && <p className="text-gray-600"><span className="font-medium">ஒரு குவிண்டால் விலை:</span> ₹{record.pricePerKilo}</p>}
                      </div>
                      <div>
                        <p className="text-gray-800 font-bold text-lg">மொத்த தொகை: ₹{record.totalAmount || '0'}</p>
                        <p className="text-orange-600 font-medium">நிலுவை தொகை: ₹{record.pendingAmount || '0'}</p>
                        <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-medium ${record.status === 'Completed'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                          }`}>
                          {record.status}
                        </span>
                        {record.notes && (
                          <p className="text-gray-600"><span className="font-medium">Notes:</span> {record.notes}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex space-x-2 ml-4">
                      <button
                        onClick={() => handleEdit(record)}
                        disabled={!firebaseReady}
                        className="text-green-600 hover:text-green-800 p-2 hover:bg-green-50 rounded transition disabled:opacity-50"
                        title="Edit"
                      >
                        <Edit size={20} />
                      </button>
                      <button
                        onClick={() => printRecord(record)}
                        className="text-blue-600 hover:text-blue-800 p-2 hover:bg-blue-50 rounded transition"
                        title="Print"
                      >
                        <FileText size={20} />
                      </button>
                      <button
                        onClick={() => handleDelete(record.id, activeTab === 'farmers' ? 'farmer' : 'dealer')}
                        disabled={!firebaseReady}
                        className="text-red-600 hover:text-red-800 p-2 hover:bg-red-50 rounded transition disabled:opacity-50"
                        title="Delete"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

           {(
  (activeTab === "farmers" && filteredFarmers.length === 0) ||
  (
    activeTab === "dealers" &&
    !selectedDealerFolder &&
    dealerFolderGroups.length === 0
  ) ||
  (
    activeTab === "dealers" &&
    selectedDealerFolder &&
    selectedDealerRecords.length === 0
  )
) && (
                <div className="bg-white rounded-xl shadow-lg p-12 text-center">
                  <p className="text-gray-500 text-lg">
                    No {activeTab} found. {firebaseReady ? `Click "Add ${activeTab === 'farmers' ? 'Farmer' : 'Dealer'}" to create a new record.` : 'Please connect to Firebase first.'}
                  </p>
                </div>
              )}
          </div>
        )}
   {activeTab === "purchase" && (
  <div className="bg-white p-6 rounded shadow space-y-4">

    {/* ===== PURCHASE FORM ===== */}

    {/* Dates */}
    <div className="flex gap-4">
      <input
        type="date"
        value={fromDate}
        onChange={e => setFromDate(e.target.value)}
        className="border px-3 py-2 rounded"
      />

      <input
        type="date"
        value={toDate}
        onChange={e => setToDate(e.target.value)}
        className="border px-3 py-2 rounded"
      />
    </div>

    {/* Entries */}
    <input
      type="number"
      placeholder="Number of Entries"
      value={purchase.entries}
      onChange={e =>
        setPurchase({ ...purchase, entries: e.target.value })
      }
      className="border px-3 py-2 rounded w-full"
    />
   <input
  type="text"
  placeholder="Company Name"
  value={purchase.company}
  onChange={e =>
    setPurchase({ ...purchase, company: e.target.value })
  }
  className="border px-3 py-2 rounded w-full"
/>

    {/* Item */}
    <div className="space-y-2">
      <label className="font-medium">பொருள்</label>

      <div className="grid grid-cols-2 gap-2">
        {items.map((item, idx) => (
          <label key={idx} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={
                purchase.thing.split(",").includes(item) ||
                (item === "Others" && showOthersPurchase)
              }
              onChange={() => handlePurchaseThingSelect(item)}
            />
            {item}
          </label>
        ))}
      </div>

      {showOthersPurchase && (
        <input
          type="text"
          placeholder="Enter custom item"
          value={customPurchaseThing}
          onChange={(e) => handleCustomPurchaseThing(e.target.value)}
          className="px-4 py-2 border rounded-lg w-full"
        />
      )}

      <input
        type="text"
        value={purchase.thing}
        readOnly
        className="px-4 py-2 border rounded-lg bg-gray-100"
      />
    </div>

    {/* Kilos */}
    <input
      type="number"
      placeholder="Kilos"
      value={purchase.kilos}
      onChange={(e) =>
        setPurchase({ ...purchase, kilos: e.target.value })
      }
      className="border px-3 py-2 rounded w-full"
    />

    {/* Rate */}
    {/* Rate */}
<div className="flex gap-2 items-center">
  <input
    type="number"
    placeholder="Rate per Kg"
    value={purchase.ratePerKg}
    onChange={e =>
      setPurchase({
        ...purchase,
        ratePerKg: e.target.value
      })
    }
    className="border px-3 py-2 rounded w-full"
  />

  <button
    type="button"
    onClick={addPurchaseRatePeriod}
    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-xl font-bold hover:bg-blue-700"
    title="Add another date/rate period"
  >
    +
  </button>
</div>
{/* ===== ADDED PURCHASE PERIODS ===== */}
{/* ===== ADDED PURCHASE PERIODS ===== */}

{purchase.ratePeriods.length > 0 && (
  <div className="mt-4 border rounded-lg p-4 bg-blue-50">

    <h3 className="font-bold text-lg mb-3">
      📋 Added Purchase Periods
    </h3>

    <div className="space-y-3">

      {purchase.ratePeriods.map((period, index) => (

        <div
          key={period.id}
          className="bg-white border rounded-lg p-3"
        >

          {/* ==========================================
              NORMAL VIEW
              ========================================== */}

          {editingPeriodId !== period.id && (

            <div className="flex items-center justify-between">

              <div>

                <p className="font-semibold">
                  {index + 1}. {period.thing}
                </p>

                <p className="text-sm text-gray-600">
                  {period.fromDate} → {period.toDate}
                </p>

                <p className="text-sm">
                  Rate: ₹{period.ratePerKg}/Kg
                  {" | "}
                  Weight: {period.totalKg} Kg
                  {" | "}
                  Amount: ₹{period.totalAmount}
                </p>

                <p className="text-xs text-gray-500 mt-1">
                  Entries: {period.entries}
                </p>

              </div>


              {/* BUTTONS */}

              <div className="flex gap-2">

                {/* EDIT */}

                <button
                  type="button"
                  onClick={() =>
                    startEditPurchasePeriod(period)
                  }
                  className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded-lg flex items-center gap-1"
                  title="Edit Purchase Period"
                >
                  <Edit size={18} />
                  Edit
                </button>


                {/* DELETE */}

                <button
                  type="button"
                  onClick={() => {

                    if (
                      window.confirm(
                        "Are you sure you want to delete this purchase period?"
                      )
                    ) {

                      setPurchase(prev => ({
                        ...prev,

                        ratePeriods:
                          prev.ratePeriods.filter(
                            p => p.id !== period.id
                          )
                      }));

                    }

                  }}
                  className="bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded-lg flex items-center gap-1"
                  title="Delete Purchase Period"
                >
                  <Trash2 size={18} />
                  Delete
                </button>

              </div>

            </div>

          )}


          {/* ==========================================
              EDIT MODE
              ========================================== */}

          {editingPeriodId === period.id && (

            <div className="space-y-3">

              <div className="font-bold text-lg text-blue-700">
                ✏️ Edit Purchase Period
              </div>


              {/* DATE */}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

                <div>

                  <label className="block text-sm font-semibold mb-1">
                    From Date
                  </label>

                  <input
                    type="date"
                    value={editingPeriod.fromDate}
                    onChange={e =>
                      setEditingPeriod(prev => ({
                        ...prev,
                        fromDate: e.target.value
                      }))
                    }
                    className="border px-3 py-2 rounded w-full"
                  />

                </div>


                <div>

                  <label className="block text-sm font-semibold mb-1">
                    To Date
                  </label>

                  <input
                    type="date"
                    value={editingPeriod.toDate}
                    onChange={e =>
                      setEditingPeriod(prev => ({
                        ...prev,
                        toDate: e.target.value
                      }))
                    }
                    className="border px-3 py-2 rounded w-full"
                  />

                </div>

              </div>


              {/* PRODUCT */}

              <div>

                <label className="block text-sm font-semibold mb-1">
                  Product
                </label>

                <input
                  type="text"
                  value={editingPeriod.thing}
                  onChange={e =>
                    setEditingPeriod(prev => ({
                      ...prev,
                      thing: e.target.value
                    }))
                  }
                  placeholder="Product"
                  className="border px-3 py-2 rounded w-full"
                />

              </div>


              {/* KILOS / RATE / ENTRIES */}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">

                <div>

                  <label className="block text-sm font-semibold mb-1">
                    Total Kilos
                  </label>

                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={editingPeriod.kilos}
                    onChange={e =>
                      setEditingPeriod(prev => ({
                        ...prev,
                        kilos: e.target.value
                      }))
                    }
                    placeholder="Kilos"
                    className="border px-3 py-2 rounded w-full"
                  />

                </div>


                <div>

                  <label className="block text-sm font-semibold mb-1">
                    Rate per Kg
                  </label>

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={editingPeriod.ratePerKg}
                    onChange={e =>
                      setEditingPeriod(prev => ({
                        ...prev,
                        ratePerKg: e.target.value
                      }))
                    }
                    placeholder="Rate per Kg"
                    className="border px-3 py-2 rounded w-full"
                  />

                </div>


                <div>

                  <label className="block text-sm font-semibold mb-1">
                    Number of Entries
                  </label>

                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={editingPeriod.entries}
                    onChange={e =>
                      setEditingPeriod(prev => ({
                        ...prev,
                        entries: e.target.value
                      }))
                    }
                    placeholder="Entries"
                    className="border px-3 py-2 rounded w-full"
                  />

                </div>

              </div>


              {/* EDIT BUTTONS */}

              <div className="flex gap-3 pt-2">

                <button
                  type="button"
                  onClick={saveEditedPurchasePeriod}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-semibold"
                >
                  💾 Save
                </button>


                <button
                  type="button"
                  onClick={cancelEditPurchasePeriod}
                  className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-semibold"
                >
                  <X size={18} />
                  Cancel
                </button>

              </div>

            </div>

          )}

        </div>

      ))}

    </div>

  </div>
)}
    {/* Totals + Buttons */}
    <div className="flex items-center justify-between border-t pt-4 mt-4">
      <div>
        <p className="font-bold">Total Kilos: {purchase.totalKg}</p>
        <p className="font-bold text-green-600">
          Total Amount: ₹ {purchase.totalAmount}
        </p>
      </div>

      <div className="flex gap-3">
        <button
          onClick={savePurchase}
          className="bg-green-600 text-white px-4 py-2 rounded"
        >
          💾 Save Purchase
        </button>

        <button
          onClick={resetPurchase}
          className="bg-red-500 text-white px-4 py-2 rounded"
        >
          🔄 Reset
        </button>
      </div>
    </div>

    {/* Split Table */}
    {purchase.splits.length > 0 && (
      <table className="w-full border mt-4">
        <thead className="bg-gray-100">
          <tr>
            <th className="p-2 border">Date</th>
            <th className="p-2 border">Name</th>
            <th className="p-2 border">Weight</th>
            <th className="p-2 border">Amount</th>
          </tr>
        </thead>

        <tbody>
          {purchase.splits.map((r, i) => (
            <tr key={i}>
              <td className="border p-2">{r.date}</td>
              <td className="border p-2">{r.name}</td>
              <td className="border p-2">{formatWeight(r.weightKg)}</td>
              <td className="border p-2">₹ {r.amount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )}

    {/* ===== SAVED PURCHASES LIST ===== */}

    <div className="mt-6">
     <div className="flex justify-between items-center mb-3">
  <h2 className="text-xl font-bold">
    📦 Saved Purchases
  </h2>

  <button
    onClick={downloadAllPurchasesExcel}
    disabled={!purchases.length}
    className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
  >
    📊 Download All Excel
  </button>
</div>

      {/* ✅ WRAP ONLY THIS PART */}
      <div id="purchase-pdf">

  {purchases.length === 0 ? (
    <p className="text-gray-500">No purchases found</p>
  ) : (
    purchases.map(p => (
      <div id={`purchase-${p.id}`} key={p.id} className="border p-4 rounded mb-3 bg-gray-50 text-base">

        {/* Buttons - hidden during PDF capture */}
        <div className="flex justify-end mb-2">
          <div className="flex gap-3">
           <button
  onClick={() => downloadPurchaseExcel(p, p.id)}
>
  📊 Excel
</button>

            <button
              onClick={() => deletePurchase(p.id)}
              className="bg-gray-800 text-white px-3 py-1 rounded text-sm"
            >
              🗑️ Delete
            </button>
          </div>
        </div>

        {/* ===== PURCHASE PERIODS ===== */}

{p.ratePeriods && p.ratePeriods.length > 0 ? (

  <div className="space-y-4">

    {p.ratePeriods.map((period, periodIndex) => (

      <div
        key={period.id || periodIndex}
        className="border rounded-lg p-4 bg-white"
      >

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">

          <p className="text-lg">
            <b>From:</b>{" "}
            {period.fromDate || "-"}
          </p>

          <p className="text-lg">
            <b>To:</b>{" "}
            {period.toDate || "-"}
          </p>

          <p className="text-lg">
            <b>பொருள்:</b>{" "}
            {period.thing || "-"}
          </p>

          <p className="text-lg">
            <b>Company:</b>{" "}
            {period.company || p.company || "-"}
          </p>

          <p className="text-lg">
            <b>மொத்த எடை:</b>{" "}
            {period.totalKg || 0} Kg
          </p>

          <p className="text-lg">
            <b>விலை:</b>{" "}
            ₹{period.ratePerKg || 0}/Kg
          </p>

        </div>

        <p className="text-lg text-green-600 font-bold mt-2">
          Total Amount: ₹
          {Number(
            period.totalAmount || 0
          ).toLocaleString("en-IN")}
        </p>

        {period.splits &&
          period.splits.length > 0 && (

          <table className="w-full border mt-3 text-base">

            <thead className="bg-gray-200">
              <tr>
                <th className="border p-2">
                  Date
                </th>

                <th className="border p-2">
                  Name
                </th>

                <th className="border p-2">
                  Weight
                </th>

                <th className="border p-2">
                  Rate
                </th>

                <th className="border p-2">
                  Amount
                </th>
              </tr>
            </thead>

            <tbody>

              {period.splits.map(
                (s, i) => (

                <tr key={i}>

                  <td className="border p-2">
                    {s.date}
                  </td>

                  <td className="border p-2">
                    {s.name}
                  </td>

                  <td className="border p-2">
                    {formatWeight(
                      s.weightKg
                    )}
                  </td>

                  <td className="border p-2">
                    ₹{period.ratePerKg}
                  </td>

                  <td className="border p-2">
                    ₹
                    {Number(
                      s.amount || 0
                    ).toLocaleString(
                      "en-IN"
                    )}
                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        )}

      </div>

    ))}

  </div>

) : (

  // Old purchase records
  <div>

    <p className="text-lg">
      <b>From:</b>{" "}
      {p.fromDate || "-"}
    </p>

    <p className="text-lg">
      <b>To:</b>{" "}
      {p.toDate || "-"}
    </p>

    <p className="text-lg">
      <b>பொருள்:</b>{" "}
      {p.thing || "-"}
    </p>

    <p className="text-lg">
      <b>Company:</b>{" "}
      {p.company || "-"}
    </p>

    <p className="text-lg">
      <b>மொத்த எடை:</b>{" "}
      {p.totalKg || 0} Kg
    </p>

    <p className="text-lg">
      <b>விலை:</b>{" "}
      ₹{p.ratePerKg || 0}/Kg
    </p>

    <p className="text-lg text-green-600 font-bold">
      Total Amount: ₹
      {Number(
        p.totalAmount || 0
      ).toLocaleString("en-IN")}
    </p>

  </div>

)}

        {/* {p.splits && p.splits.length > 0 && (
          <table className="w-full border mt-3 text-base">
            <thead className="bg-gray-200">
              <tr>
                <th className="border p-2">Date</th>
                <th className="border p-2">Name</th>
                <th className="border p-2">Weight</th>
                <th className="border p-2">Amount</th>
              </tr>
            </thead>
            <tbody>
              {p.splits.map((s, i) => (
                <tr key={i}>
                  <td className="border p-2">{s.date}</td>
                  <td className="border p-2">{s.name}</td>
                  <td className="border p-2"> {formatWeight(s.weightKg)}</td>
                  <td className="border p-2">₹{s.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )} */}

      </div>
    ))
  )}

</div>
    </div>

  </div>
)}


        {showDebtStatement && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl p-6 w-full max-w-4xl shadow-xl flex flex-col max-h-[85vh]">

              <div className="flex justify-between items-center mb-4 flex-shrink-0">
                <h3 className="text-2xl font-bold text-blue-600">
                  📄 Debt Statement
                </h3>
                <button
                  onClick={() => setShowDebtStatement(false)}
                  className="text-red-600 font-bold text-2xl hover:text-red-800"
                >
                  ✖
                </button>
              </div>

              {/* TABLE - Scrollable */}
              <div className="overflow-auto border-2 rounded-lg flex-1 mb-4">
                <table className="w-full border-collapse text-base">
                  <thead className="bg-gray-100 sticky top-0">
                    <tr>
                      <th className="border p-3 font-bold text-base">Date</th>
                      <th className="border p-3 font-bold text-base">Name</th>
                      <th className="border p-3 font-bold text-base">Address</th>
                      <th className="border p-3 font-bold text-base">Type</th>
                      <th className="border p-3 text-right font-bold text-base">Amount (₹)</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredDebts.map((d, i) => (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="border p-3 font-semibold">{d.date}</td>
                        <td className="border p-3 font-semibold">{d.name}</td>
                        <td className="border p-3 font-semibold">{d.address}</td>
                        <td className="border p-3 font-semibold">{d.type}</td>
                        <td className="border p-3 text-right font-bold text-red-600 text-base">
                          ₹ {toNumber(d.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* TOTAL - Fixed at bottom */}
              <div className="text-right text-xl font-bold text-green-700 flex-shrink-0 border-t-2 pt-4">
                Total Debt Amount: ₹ {totalDebtAmount}
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
};

export default KeerthanaTraders;