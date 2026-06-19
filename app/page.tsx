"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Search,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Plus,
  Edit2,
  Trash2,
  Users,
  TrendingUp,
  Send,
  FileSpreadsheet,
  Printer,
  Settings,
  MessageSquare,
  Award,
  Sparkles,
  Clock,
  RefreshCw,
  UserX,
  X,
  Check,
  Smartphone,
  CheckCircle,
  Filter,
  History,
  Database,
  CloudUpload,
  CloudDownload,
  Copy,
  ExternalLink,
  FileCode,
  Settings2
} from "lucide-react";

import {
  GoogleSheetsConfig,
  DEFAULT_SHEETS_CONFIG,
  extractSpreadsheetId,
  parseGoogleVizJson,
  downloadTemplateCsv,
  generateAppsScriptCode,
} from "../lib/sheets";

// --- DATA TYPES & STRUCTURES ---
export interface AttendanceHistoryEntry {
  id: string;
  memberId: string;
  memberName: string;
  date: string;
  oldStatus: "present" | "absent_excused" | "absent_unexcused" | "Chưa điểm danh";
  newStatus: "present" | "absent_excused" | "absent_unexcused";
  oldNote: string;
  newNote: string;
  updatedAt: string;
  operator: string;
}

export interface UnionMember {
  id: string;
  name: string;
  dob: number; // Year of Birth
  gender: "Nam" | "Nữ";
  position: "Bí thư" | "Phó Bí thư" | "Ủy viên BCH" | "Đoàn viên";
  org: string;
  note: string;
  phone: string;
  email: string;
  joinDate: string;
  active: boolean;
}

export interface AttendanceStatus {
  status: "present" | "absent_excused" | "absent_unexcused";
  note: string;
}

export interface DailyAttendance {
  [memberId: string]: AttendanceStatus;
}

export interface AttendanceStore {
  [date: string]: DailyAttendance;
}

export interface WebhookConfig {
  webhookUrl: string;
  groupName: string;
  botName: string;
}

export interface SystemConfig {
  agencyName: string;
  activityLocation: string;
  secretaryName: string;
  systemOwner: string;
  logoUrl: string;
}

const DEFAULT_SYSTEM_CONFIG: SystemConfig = {
  agencyName: "Chi Đoàn Khối Cơ Quan",
  activityLocation: "Hà Nội",
  secretaryName: "Đỗ Văn Đạt",
  systemOwner: "Ban Chấp hành Chi Đoàn",
  logoUrl: ""
};

// --- SYSTEM COMPILER PURITY HELPERS ---
function generateHistoryId(): string {
  if (typeof window !== "undefined") {
    return "h_" + window.crypto.randomUUID();
  }
  return "h_" + Math.random().toString(36).substring(2, 6);
}

function getSystemFormattedTime(): string {
  const d = new Date();
  return d.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }) + " - " + d.toLocaleDateString("vi-VN");
}

// --- SEED SEED DATA ---
const SEED_MEMBERS: UnionMember[] = [
  { id: "m1", name: "Nguyễn Văn Nam", dob: 1998, gender: "Nam", position: "Bí thư", org: "Chi Đoàn Khối Cơ Quan", note: "", phone: "0912345678", email: "nam.nv@union.org.vn", joinDate: "2014-03-26", active: true },
  { id: "m2", name: "Trần Thị Mai", dob: 2000, gender: "Nữ", position: "Phó Bí thư", org: "Chi Đoàn Khối Cơ Quan", note: "", phone: "0923456789", email: "mai.tth@union.org.vn", joinDate: "2016-05-19", active: true },
  { id: "m3", name: "Lê Hoàng Hải", dob: 1999, gender: "Nam", position: "Ủy viên BCH", org: "Chi Đoàn Khối Cơ Quan", note: "", phone: "0934567890", email: "hai.lh@union.org.vn", joinDate: "2015-10-20", active: true },
  { id: "m4", name: "Phạm Thùy Linh", dob: 2001, gender: "Nữ", position: "Đoàn viên", org: "", note: "", phone: "0945678901", email: "linh.pt@union.org.vn", joinDate: "2017-03-26", active: true },
  { id: "m5", name: "Hoàng Minh Đức", dob: 2002, gender: "Nam", position: "Đoàn viên", org: "", note: "", phone: "0956789012", email: "duc.hm@union.org.vn", joinDate: "2018-09-02", active: true },
  { id: "m6", name: "Đỗ Hồng Ngọc", dob: 2000, gender: "Nữ", position: "Đoàn viên", org: "", note: "", phone: "0967890123", email: "ngoc.dh@union.org.vn", joinDate: "2016-11-20", active: true },
  { id: "m7", name: "Phan Thanh Sơn", dob: 1997, gender: "Nam", position: "Đoàn viên", org: "", note: "", phone: "0978901234", email: "son.pt@union.org.vn", joinDate: "2013-03-26", active: true },
  { id: "m8", name: "Bùi Khánh Vy", dob: 2003, gender: "Nữ", position: "Đoàn viên", org: "", note: "", phone: "0989012345", email: "vy.bk@union.org.vn", joinDate: "2019-05-15", active: true },
  { id: "m9", name: "Vũ Thành Nam", dob: 2001, gender: "Nam", position: "Đoàn viên", org: "", note: "", phone: "0990123456", email: "nam.vt@union.org.vn", joinDate: "2017-02-12", active: true },
  { id: "m10", name: "Ngô Phương Thảo", dob: 1999, gender: "Nữ", position: "Đoàn viên", org: "", note: "", phone: "0901234567", email: "thao.np@union.org.vn", joinDate: "2015-08-18", active: true },
  { id: "m11", name: "Trịnh Gia Bảo", dob: 2004, gender: "Nam", position: "Đoàn viên", org: "", note: "", phone: "0912123456", email: "bao.tg@union.org.vn", joinDate: "2020-03-26", active: true },
  { id: "m12", name: "Nguyễn Ngọc Hà", dob: 2002, gender: "Nữ", position: "Đoàn viên", org: "", note: "", phone: "0923234567", email: "ha.nn@union.org.vn", joinDate: "2018-03-26", active: true },
];

const SEED_ATTENDANCE: AttendanceStore = {
  "2026-06-11": {
    "m1": { status: "present", note: "" }, "m2": { status: "present", note: "" }, "m3": { status: "present", note: "" },
    "m4": { status: "present", note: "" }, "m5": { status: "present", note: "" }, "m6": { status: "present", note: "" },
    "m7": { status: "present", note: "" }, "m8": { status: "present", note: "" }, "m9": { status: "present", note: "" },
    "m10": { status: "present", note: "" }, "m11": { status: "absent_excused", note: "Ốm đi viện khám" }, "m12": { status: "absent_unexcused", note: "Không liên lạc được" }
  },
  "2026-06-12": {
    "m1": { status: "present", note: "" }, "m2": { status: "present", note: "" }, "m3": { status: "present", note: "" },
    "m4": { status: "present", note: "" }, "m5": { status: "present", note: "" }, "m6": { status: "present", note: "" },
    "m7": { status: "present", note: "" }, "m8": { status: "absent_excused", note: "Bận thi tốt nghiệp" }, "m9": { status: "present", note: "" },
    "m10": { status: "present", note: "" }, "m11": { status: "present", note: "" }, "m12": { status: "present", note: "" }
  },
  "2026-06-13": {
    "m1": { status: "present", note: "" }, "m2": { status: "present", note: "" }, "m3": { status: "present", note: "" },
    "m4": { status: "present", note: "" }, "m5": { status: "present", note: "" }, "m6": { status: "present", note: "" },
    "m7": { status: "present", note: "" }, "m8": { status: "present", note: "" }, "m9": { status: "present", note: "" },
    "m10": { status: "present", note: "" }, "m11": { status: "present", note: "" }, "m12": { status: "present", note: "" }
  },
  "2026-06-14": {
    "m1": { status: "present", note: "" }, "m2": { status: "present", note: "" }, "m3": { status: "present", note: "" },
    "m4": { status: "present", note: "" }, "m5": { status: "absent_excused", note: "Bận thi môn phụ" }, "m6": { status: "present", note: "" },
    "m7": { status: "present", note: "" }, "m8": { status: "present", note: "" }, "m9": { status: "present", note: "" },
    "m10": { status: "present", note: "" }, "m11": { status: "present", note: "" }, "m12": { status: "present", note: "" }
  },
  "2026-06-15": {
    "m1": { status: "present", note: "" }, "m2": { status: "present", note: "" }, "m3": { status: "present", note: "" },
    "m4": { status: "present", note: "" }, "m5": { status: "present", note: "" }, "m6": { status: "present", note: "" },
    "m7": { status: "present", note: "" }, "m8": { status: "present", note: "" }, "m9": { status: "present", note: "" },
    "m10": { status: "present", note: "" }, "m11": { status: "absent_excused", note: "Nghỉ gia đình có việc hiếu" }, "m12": { status: "absent_unexcused", note: "Vắng không lý do" }
  }
};

const DEFAULT_WEBHOOK: WebhookConfig = {
  webhookUrl: "https://graph.facebook.com/v18.0/mess-group-webhook-mock-url",
  groupName: "Chi Đoàn Khối Cơ Quan - Xung Kích",
  botName: "Chi Đoàn Bot"
};

export default function YouthUnionDashboard() {
  const [mounted, setMounted] = useState(false);
  const [members, setMembers] = useState<UnionMember[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("union_members");
      return saved ? JSON.parse(saved) : SEED_MEMBERS;
    }
    return SEED_MEMBERS;
  });
  const [attendance, setAttendance] = useState<AttendanceStore>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("union_attendance");
      return saved ? JSON.parse(saved) : SEED_ATTENDANCE;
    }
    return SEED_ATTENDANCE;
  });
  const [webhook, setWebhook] = useState<WebhookConfig>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("union_webhook");
      return saved ? JSON.parse(saved) : DEFAULT_WEBHOOK;
    }
    return DEFAULT_WEBHOOK;
  });

  const [systemConfig, setSystemConfig] = useState<SystemConfig>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("union_system_config");
      return saved ? JSON.parse(saved) : DEFAULT_SYSTEM_CONFIG;
    }
    return DEFAULT_SYSTEM_CONFIG;
  });

  const saveSystemConfig = (updated: SystemConfig) => {
    setSystemConfig(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("union_system_config", JSON.stringify(updated));
    }
  };
  
  const [sheetsConfig, setSheetsConfig] = useState<GoogleSheetsConfig>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("union_sheets_config");
      return saved ? JSON.parse(saved) : DEFAULT_SHEETS_CONFIG;
    }
    return DEFAULT_SHEETS_CONFIG;
  });
  
  const [isSyncingSheets, setIsSyncingSheets] = useState(false);
  const [showScriptModal, setShowScriptModal] = useState(false);
  
  // Tab control & Filter State
  const [activeTab, setActiveTab] = useState<"attendance" | "members" | "stats" | "notify" | "report" | "system" | "sheets">("attendance");
  const [selectedDate, setSelectedDate] = useState("2026-06-16");
  const [searchQuery, setSearchQuery] = useState("");
  const [posFilter, setPosFilter] = useState("Tất cả");

  // Add Member form temporary state
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [newMember, setNewMember] = useState<Omit<UnionMember, "id">>({
    name: "", dob: 2000, gender: "Nam", position: "Đoàn viên", org: "", note: "", phone: "", email: "", joinDate: "2018-03-26", active: true
  });
  
  // Edit Member temporal state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingMember, setEditingMember] = useState<UnionMember | null>(null);

  // Messenger simulation state
  const [simulatedChat, setSimulatedChat] = useState<Array<{ sender: string; message: string; isBot: boolean; time: string; delay?: number }>>([
    { sender: "Đồng chí Nam (Bí thư)", message: "Alo cả nhà ơi, chiều nay Chi đoàn có buổi sinh hoạt chủ điểm đột xuất nhé!", isBot: false, time: "14:15" },
    { sender: "Đồng chí Mai", message: "Em đã chuẩn bị sẵn tài liệu in ấn và phòng họp rồi ạ.", isBot: false, time: "14:18" }
  ]);
  const [isSendingNotification, setIsSendingNotification] = useState(false);
  const [showToast, setShowToast] = useState<string | null>(null);

  // States for forcing mandatory notes on absence
  const [absencePrompt, setAbsencePrompt] = useState<{
    memberId: string;
    status: "absent_excused" | "absent_unexcused";
    memberName: string;
  } | null>(null);
  const [absenceNoteText, setAbsenceNoteText] = useState("");
  const [absenceNoteError, setAbsenceNoteError] = useState("");

  // State to store real-time attendance update history logs
  const [history, setHistory] = useState<AttendanceHistoryEntry[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("union_attendance_history");
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });

  // AI Assistant Analysis State
  const [aiAnalysisResult, setAiAnalysisResult] = useState<string>("");
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Custom Report Date Range
  const [reportStartDate, setReportStartDate] = useState("2026-06-11");
  const [reportEndDate, setReportEndDate] = useState("2026-06-16");
  const [showPrintModal, setShowPrintModal] = useState(false);

  // Clock
  const [currentTime, setCurrentTime] = useState("");

  // Confirmation states for deletions (replacing native confirm inside iframe)
  const [memberToDelete, setMemberToDelete] = useState<{ id: string; name: string } | null>(null);
  const [showHistoryDeleteConfirm, setShowHistoryDeleteConfirm] = useState(false);

  // Hydrate states with LocalStorage in client-side
  useEffect(() => {
    if (typeof window !== "undefined") {
      if (!localStorage.getItem("union_members")) {
        localStorage.setItem("union_members", JSON.stringify(SEED_MEMBERS));
      }
      if (!localStorage.getItem("union_attendance")) {
        localStorage.setItem("union_attendance", JSON.stringify(SEED_ATTENDANCE));
      }
    }

    const mountTimer = setTimeout(() => {
      setMounted(true);
    }, 10);

    const clockTimer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    }, 1000);

    return () => {
      clearTimeout(mountTimer);
      clearInterval(clockTimer);
    };
  }, []);

  // Save utility triggers
  const triggerToast = (msg: string) => {
    setShowToast(msg);
    setTimeout(() => setShowToast(null), 3000);
  };

  const saveMembers = (updated: UnionMember[]) => {
    setMembers(updated);
    localStorage.setItem("union_members", JSON.stringify(updated));
    
    // Auto background sheet sync on member modifications if enabled
    if (typeof window !== "undefined") {
      const savedConfig = localStorage.getItem("union_sheets_config");
      if (savedConfig) {
        try {
          const config = JSON.parse(savedConfig) as GoogleSheetsConfig;
          if (config.isConnected && config.appsScriptUrl) {
            fetch(config.appsScriptUrl, {
              method: "POST",
              mode: "no-cors",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ members: updated, attendance: attendance })
            }).catch(e => console.error("Auto members sheet sync error:", e));
          }
        } catch (_) {}
      }
    }
  };

  const saveAttendance = (updated: AttendanceStore) => {
    setAttendance(updated);
    localStorage.setItem("union_attendance", JSON.stringify(updated));
    
    // Auto background sheet sync on attendance modifications if enabled
    if (typeof window !== "undefined") {
      const savedConfig = localStorage.getItem("union_sheets_config");
      if (savedConfig) {
        try {
          const config = JSON.parse(savedConfig) as GoogleSheetsConfig;
          if (config.isConnected && config.appsScriptUrl) {
            fetch(config.appsScriptUrl, {
              method: "POST",
              mode: "no-cors",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ members: members, attendance: updated })
            }).catch(e => console.error("Auto attendance sheet sync error:", e));
          }
        } catch (_) {}
      }
    }
  };

  // --- GOOGLE SHEETS SYNC ACTIONS ---
  const syncFromSheets = async (configOverride?: GoogleSheetsConfig) => {
    const config = configOverride || sheetsConfig;
    const sheetId = extractSpreadsheetId(config.spreadsheetUrl);
    if (!sheetId) {
      triggerToast("⚠️ Vui lòng nhập đường dẫn Google Sheet hợp lệ!");
      return;
    }

    setIsSyncingSheets(true);
    triggerToast("🔄 Đang tải dữ liệu từ Google Sheets...");

    try {
      // 1. Fetch from sheet using public visualizer JSON url
      const membersUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent("Danh sách Đoàn viên")}`;
      const membersRes = await fetch(membersUrl);
      const membersTxt = await membersRes.text();
      const memberRows = parseGoogleVizJson(membersTxt);

      const parsedMembers: UnionMember[] = [];
      if (memberRows && memberRows.length > 0) {
        memberRows.forEach((row, idx) => {
          if (idx === 0) {
            const h0 = String(row[0] || "").toLowerCase();
            if (h0.includes("đoàn viên") || h0.includes("mã")) return; // Skip headers
          }
          if (!row[0] || !row[1]) return;
          parsedMembers.push({
            id: String(row[0]).trim(),
            name: String(row[1]).trim(),
            dob: Number(row[2]) || 2000,
            gender: String(row[3]).trim() === "Nữ" ? "Nữ" : "Nam",
            position: (String(row[4]).trim() as any) || "Đoàn viên",
            org: row.length >= 11 ? String(row[5] || "").trim() : "",
            note: row.length >= 11 ? String(row[6] || "").trim() : "",
            phone: row.length >= 11 ? String(row[7] || "").trim() : String(row[5] || "").trim(),
            email: row.length >= 11 ? String(row[8] || "").trim() : String(row[6] || "").trim(),
            joinDate: row.length >= 11 ? (String(row[9]).trim() || "2018-03-26") : (row[7] ? String(row[7]).trim() : "2018-03-26"),
            active: row.length >= 11 ? String(row[10] || "").trim() !== "Tạm khóa" : String(row[8] || "").trim() !== "Tạm khóa"
          });
        });
      }

      // 2. Fetch attendance
      const attUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent("Điểm danh")}`;
      const attRes = await fetch(attUrl);
      const attTxt = await attRes.text();
      const attRows = parseGoogleVizJson(attTxt);

      const parsedAttendance: AttendanceStore = {};
      if (attRows && attRows.length > 0) {
        attRows.forEach((row, idx) => {
          if (idx === 0) {
            const h0 = String(row[0] || "").toLowerCase();
            if (h0.includes("đoàn viên") || h0.includes("mã")) return; // Skip headers
          }
          const mId = String(row[0]).trim();
          const sDate = String(row[2]).trim(); // Column C is Date (Ngày sinh hoạt)
          const statusText = String(row[3]).trim(); // Column D is Status
          const note = String(row[4] || "").trim(); // Column E is Ghi chú
          
          if (!mId || !sDate) return;

          // Process google vis date object String output Date(yyyy, mm, dd)
          let formattedDate = sDate;
          if (sDate.startsWith("Date(")) {
            const parts = sDate.replace("Date(", "").replace(")", "").split(",");
            if (parts.length >= 3) {
              const y = parseInt(parts[0]);
              const m = parseInt(parts[1]) + 1; // 0-indexed in JS/Google
              const d = parseInt(parts[2]);
              formattedDate = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            }
          }

          if (!parsedAttendance[formattedDate]) {
            parsedAttendance[formattedDate] = {};
          }

          parsedAttendance[formattedDate][mId] = {
            status: statusText.includes("Không phép") || statusText === "absent_unexcused" ? "absent_unexcused" : (statusText.includes("Có phép") || statusText === "absent_excused" ? "absent_excused" : "present"),
            note: note || ""
          };
        });
      }

      // If Apps Script Webhook is configured, we can fetch live data with edit support (GET)
      if (config.appsScriptUrl) {
        try {
          const res = await fetch(config.appsScriptUrl);
          const gasRes = await res.json();
          if (gasRes.success && gasRes.data) {
            const { members: gasMembers, attendance: gasAttendance } = gasRes.data;
            if (gasMembers && gasMembers.length > 0) {
              gasMembers.forEach((m: any) => {
                const existingIdx = parsedMembers.findIndex(pm => pm.id === m.id);
                if (existingIdx > -1) {
                  parsedMembers[existingIdx] = m;
                } else {
                  parsedMembers.push(m);
                }
              });
            }
            if (gasAttendance && Object.keys(gasAttendance).length > 0) {
              Object.keys(gasAttendance).forEach(d => {
                parsedAttendance[d] = {
                  ...(parsedAttendance[d] || {}),
                  ...gasAttendance[d]
                };
              });
            }
          }
        } catch (_) {}
      }

      if (parsedMembers.length > 0) {
        setMembers(parsedMembers);
        localStorage.setItem("union_members", JSON.stringify(parsedMembers));
      }
      if (Object.keys(parsedAttendance).length > 0) {
        setAttendance(parsedAttendance);
        localStorage.setItem("union_attendance", JSON.stringify(parsedAttendance));
      }

      const updatedConfig = {
        ...config,
        spreadsheetId: sheetId,
        isConnected: true,
        lastSyncedAt: getSystemFormattedTime()
      };
      setSheetsConfig(updatedConfig);
      localStorage.setItem("union_sheets_config", JSON.stringify(updatedConfig));
      triggerToast("✅ Đồng bộ hóa từ Google Sheets thành công!");
    } catch (err: any) {
      console.error(err);
      triggerToast("❌ Nhập lỗi: Chắc chắn đã chia sẻ Sheet hiển thị công khai!");
    } finally {
      setIsSyncingSheets(false);
    }
  };

  const syncToSheets = async (configOverride?: GoogleSheetsConfig) => {
    const config = configOverride || sheetsConfig;
    if (!config.appsScriptUrl) {
      triggerToast("⚠️ Vui lòng cấu hình Apps Script Webhook để lưu dữ liệu lên Google Sheets!");
      return;
    }

    setIsSyncingSheets(true);
    triggerToast("📤 Đang lưu dữ liệu lên Google Sheets...");

    try {
      await fetch(config.appsScriptUrl, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          members: members,
          attendance: attendance
        })
      });

      const updatedConfig = {
        ...config,
        isConnected: true,
        lastSyncedAt: getSystemFormattedTime()
      };
      setSheetsConfig(updatedConfig);
      localStorage.setItem("union_sheets_config", JSON.stringify(updatedConfig));
      triggerToast("✅ Đã gửi lệnh lưu lên Google Sheets thành công!");
    } catch (err: any) {
      console.error(err);
      triggerToast("❌ Đẩy dữ liệu thất bại. Xem lại cấu hình Webhook!");
    } finally {
      setIsSyncingSheets(false);
    }
  };

  // Ensure current date is initialized in attendance
  const getDailyAttendance = (date: string): DailyAttendance => {
    if (!attendance[date]) {
      const defaultDay: DailyAttendance = {};
      members.forEach((m) => {
        defaultDay[m.id] = { status: "present", note: "" };
      });
      return defaultDay;
    }
    // Also merge in any new members that aren't in that date's record yet
    const record = { ...attendance[date] };
    let altered = false;
    members.forEach((m) => {
      if (!record[m.id]) {
        record[m.id] = { status: "present", note: "" };
        altered = true;
      }
    });
    if (altered) {
      setTimeout(() => {
        const nextStore = { ...attendance, [date]: record };
        saveAttendance(nextStore);
      }, 0);
    }
    return record;
  };

  // Helper to record history entries
  const addHistoryEntry = (
    memberId: string,
    date: string,
    oldStatus: string,
    newStatus: string,
    oldNote: string,
    newNote: string
  ) => {
    const member = members.find((m) => m.id === memberId);
    if (!member) return;

    // Skip if nothing actually changed
    if (oldStatus === newStatus && oldNote === newNote) return;

    const entry: AttendanceHistoryEntry = {
      id: generateHistoryId(),
      memberId,
      memberName: member.name,
      date,
      oldStatus: oldStatus as any,
      newStatus: newStatus as any,
      oldNote: oldNote || "",
      newNote: newNote || "",
      updatedAt: getSystemFormattedTime(),
      operator: "Ban Chấp hành"
    };

    setHistory((prev) => {
      const nextHistory = [entry, ...prev].slice(0, 50);
      localStorage.setItem("union_attendance_history", JSON.stringify(nextHistory));
      return nextHistory;
    });
  };

  // Toggle specific member's status for the current selected date
  const updateMemberStatus = (memberId: string, status: "present" | "absent_excused" | "absent_unexcused") => {
    const daily = { ...getDailyAttendance(selectedDate) };
    const oldStatus = daily[memberId]?.status || "Chưa điểm danh";
    const oldNote = daily[memberId]?.note || "";

    if (status === "present") {
      daily[memberId] = { status: "present", note: "" };
      const nextStore = { ...attendance, [selectedDate]: daily };
      saveAttendance(nextStore);
      setAiAnalysisResult("");

      addHistoryEntry(memberId, selectedDate, oldStatus, "present", oldNote, "");
      triggerToast(`Đã ghi nhận Đ/C ${members.find(m => m.id === memberId)?.name} CÓ MẶT`);
    } else {
      const member = members.find((m) => m.id === memberId);
      if (member) {
        setAbsencePrompt({
          memberId,
          status,
          memberName: member.name
        });
        setAbsenceNoteText(oldNote || "");
        setAbsenceNoteError("");
      }
    }
  };

  const confirmAbsenceWithNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!absencePrompt) return;

    const note = absenceNoteText.trim();
    if (!note) {
      setAbsenceNoteError("Lý do vắng mặt / phản hồi là thông tin bắt buộc!");
      return;
    }

    const { memberId, status } = absencePrompt;
    const daily = { ...getDailyAttendance(selectedDate) };
    const oldStatus = daily[memberId]?.status || "Chưa điểm danh";
    const oldNote = daily[memberId]?.note || "";

    daily[memberId] = { status, note };
    const nextStore = { ...attendance, [selectedDate]: daily };
    saveAttendance(nextStore);
    setAiAnalysisResult("");

    addHistoryEntry(memberId, selectedDate, oldStatus, status, oldNote, note);

    setAbsencePrompt(null);
    setAbsenceNoteText("");
    setAbsenceNoteError("");
    triggerToast(`Đã lưu trạng thái vắng mặt b/s ${absencePrompt.memberName}`);
  };

  const updateMemberNote = (memberId: string, note: string) => {
    const daily = { ...getDailyAttendance(selectedDate) };
    const oldStatus = daily[memberId]?.status || "Chưa điểm danh";
    const oldNote = daily[memberId]?.note || "";

    // For absence, note is mandatory. Show warning toasts or block emptying but let them type.
    daily[memberId] = { ...daily[memberId], note };
    const nextStore = { ...attendance, [selectedDate]: daily };
    saveAttendance(nextStore);

    addHistoryEntry(memberId, selectedDate, oldStatus, oldStatus as any, oldNote, note);
  };

  // Trigger mark all present
  const markAllPresent = () => {
    const daily = { ...getDailyAttendance(selectedDate) };
    let changed = false;
    filteredMembers.forEach((m) => {
      const oldStatus = daily[m.id]?.status || "Chưa điểm danh";
      const oldNote = daily[m.id]?.note || "";
      if (oldStatus !== "present") {
        daily[m.id] = { status: "present", note: "" };
        addHistoryEntry(m.id, selectedDate, oldStatus, "present", oldNote, "");
        changed = true;
      }
    });

    if (changed) {
      const nextStore = { ...attendance, [selectedDate]: daily };
      saveAttendance(nextStore);
      setAiAnalysisResult("");
      triggerToast("Đã điểm danh CÓ MẶT cho toàn bộ bộ lọc!");
    } else {
      triggerToast("Tất cả đoàn viên trong bộ lọc đã có mặt!");
    }
  };

  // Reset attendance for current day
  const resetAttendance = () => {
    const daily = { ...getDailyAttendance(selectedDate) };
    let changed = false;
    members.forEach((m) => {
      const oldStatus = daily[m.id]?.status || "Chưa điểm danh";
      const oldNote = daily[m.id]?.note || "";
      if (oldStatus !== "present" || oldNote !== "") {
        daily[m.id] = { status: "present", note: "" };
        addHistoryEntry(m.id, selectedDate, oldStatus, "present", oldNote, "");
        changed = true;
      }
    });

    if (changed) {
      const nextStore = { ...attendance, [selectedDate]: daily };
      saveAttendance(nextStore);
      setAiAnalysisResult("");
      triggerToast(`Đã khôi phục điểm danh ngày ${formatVnDate(selectedDate)}`);
    } else {
      triggerToast("Bảng điểm danh đã ở trạng thái khôi phục mặc định.");
    }
  };

  // Create new member
  const handleAddMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMember.name.trim() || !newMember.org.trim() || !newMember.note.trim()) return;
    const newId = "m_" + Date.now();
    const created: UnionMember = {
      id: newId,
      ...newMember
    };
    const nextMembers = [...members, created];
    saveMembers(nextMembers);
    setIsAddingMember(false);
    setNewMember({ name: "", dob: 2000, gender: "Nam", position: "Đoàn viên", org: "", note: "", phone: "", email: "", joinDate: "2018-03-26", active: true });
    triggerToast(`Đã thêm mới đoàn viên ${created.name}`);
  };

  // Delete Member flow
  const handleDeleteMember = (id: string, name: string) => {
    setMemberToDelete({ id, name });
  };

  const confirmDeleteMemberExecution = () => {
    if (memberToDelete) {
      const { id, name } = memberToDelete;
      const remaining = members.filter((m) => m.id !== id);
      saveMembers(remaining);
      triggerToast(`Đã xóa đoàn viên ${name}`);
      setMemberToDelete(null);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    if (typeof window !== "undefined") {
      localStorage.removeItem("union_attendance_history");
    }
    setShowHistoryDeleteConfirm(false);
    triggerToast("Đã xóa toàn bộ nhật ký điểm danh");
  };

  // Update Member details inline
  const startEditMember = (m: UnionMember) => {
    setEditingId(m.id);
    setEditingMember({ ...m });
  };

  const handleEditMemberSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editingMember || !editingMember.name.trim() || !editingMember.org.trim() || !editingMember.note.trim()) return;
    const nextMembers = members.map((m) => (m.id === editingMember.id ? editingMember : m));
    saveMembers(nextMembers);
    setEditingId(null);
    setEditingMember(null);
    triggerToast(`Đã cập nhật thông tin đồng chí ${editingMember.name}`);
  };

  const saveEditingMember = () => {
    handleEditMemberSubmit();
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditingMember(null);
  };

  // Date controls helper
  const adjustDate = (days: number) => {
    const cur = new Date(selectedDate);
    cur.setDate(cur.getDate() + days);
    setSelectedDate(cur.toISOString().split("T")[0]);
  };

  const setToday = () => {
    setSelectedDate("2026-06-16"); // Hardcoded constant matching current calendar context mock to maintain historical sanity
  };

  const formatVnDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split("-");
    return `${day}/${month}/${year}`;
  };

  // Calculations for today statistics
  const currentDailyAt = getDailyAttendance(selectedDate);
  const totalInRegistry = members.filter(m => m.active).length;
  
  const presentsCount = members.filter((m) => m.active && currentDailyAt[m.id]?.status === "present").length;
  const excusedCount = members.filter((m) => m.active && currentDailyAt[m.id]?.status === "absent_excused").length;
  const unexcusedCount = members.filter((m) => m.active && currentDailyAt[m.id]?.status === "absent_unexcused").length;
  const totalChecked = presentsCount + excusedCount + unexcusedCount;
  const attendanceRate = totalChecked > 0 ? (presentsCount / totalChecked) * 100 : 100;

  const absentMembers = members.filter((m) => m.active && (currentDailyAt[m.id]?.status === "absent_excused" || currentDailyAt[m.id]?.status === "absent_unexcused"));

  // Filter members list based on query & position dropdown
  const filteredMembers = members.filter((m) => {
    if (!m.active) return false;
    const matchesSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          m.phone.includes(searchQuery) ||
                          m.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPos = posFilter === "Tất cả" || m.position === posFilter;
    return matchesSearch && matchesPos;
  });

  // Compiled Data for Report Range
  const getCompiledReport = () => {
    const attendanceDatesInRange = Object.keys(attendance)
      .filter((date) => date >= reportStartDate && date <= reportEndDate)
      .sort();

    return members.map((m) => {
      let presentCounts = 0;
      let excusedCounts = 0;
      let unexcusedCounts = 0;
      const sessions = attendanceDatesInRange.length;

      attendanceDatesInRange.forEach((d) => {
        const status = attendance[d]?.[m.id]?.status || "present";
        if (status === "present") presentCounts++;
        else if (status === "absent_excused") excusedCounts++;
        else if (status === "absent_unexcused") unexcusedCounts++;
      });

      const rate = sessions > 0 ? (presentCounts / sessions) * 100 : 100;
      return {
        id: m.id,
        name: m.name,
        dob: m.dob,
        gender: m.gender,
        position: m.position,
        total: sessions,
        present: presentCounts,
        excused: excusedCounts,
        unexcused: unexcusedCounts,
        attendanceRate: rate,
      };
    });
  };

  const compiledReport = getCompiledReport();

  // Export CSV handler
  const handleExportCSV = () => {
    // Generate Vietnamese CSV content
    const systemLines = [
      `Tên cơ quan: ${systemConfig.agencyName}`,
      `Địa điểm hoạt động: ${systemConfig.activityLocation}`,
      `Bí thư Chi đoàn: ${systemConfig.secretaryName}`,
      `Người phụ trách hệ thống: ${systemConfig.systemOwner}`,
      ""
    ].join("\n");
    const csvHeaders = "Họ và tên,Năm sinh,Giới tính,Chức vụ,Tổng số buổi điểm danh,Số buổi có mặt,Vắng có phép,Vắng không phép,Tỉ lệ chuyên cần (%)\n";
    const rows = compiledReport
      .map((item) => {
        return `"${item.name}",${item.dob},"${item.gender}","${item.position}",${item.total},${item.present},${item.excused},${item.unexcused},${item.attendanceRate.toFixed(1)}`;
      })
      .join("\n");

    // Add UTF-8 Byte Order Mark (BOM) to make Excel display Vietnamese correctly immediately
    const csvContent = "\uFEFF" + systemLines + csvHeaders + rows;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.className = "hidden";
    link.setAttribute("href", url);
    link.setAttribute("download", `Bao_cao_chuyen_can_Chi_Doan_${reportStartDate}_den_${reportEndDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast("Đã xuất file CSV thành công!");
  };

  // Messenger message content generator
  const generateNotificationMessage = () => {
    const listExcused = members
      .filter((m) => m.active && currentDailyAt[m.id]?.status === "absent_excused")
      .map((m) => `   + Đ/c ${m.name} (${currentDailyAt[m.id]?.note || "Có phép"})`);
    
    const listUnexcused = members
      .filter((m) => m.active && currentDailyAt[m.id]?.status === "absent_unexcused")
      .map((m) => `   + Đ/c ${m.name}`);

    let template = `📢 [CHI ĐOÀN BÁO CÁO ĐIỂM DANH] 
Ngày điểm danh: ${formatVnDate(selectedDate)}
----------------------------------
🍀 Tổng số đoàn viên: ${totalInRegistry} đồng chí
✅ Có mặt: ${presentsCount} / ${totalInRegistry} (${attendanceRate.toFixed(1)}%)
❌ Vắng mặt: ${excusedCount + unexcusedCount} đồng chí

${excusedCount > 0 ? `🔹 Vắng CÓ PHÉP (${excusedCount}):\n${listExcused.join("\n")}\n` : "🔹 Vắng CÓ PHÉP: Không có\n"}${unexcusedCount > 0 ? `🔸 Vắng KHÔNG PHÉP (${unexcusedCount}):\n${listUnexcused.join("\n")}\n` : "🔸 Vắng KHÔNG PHÉP: Không có\n"}----------------------------------
⚠️ [Nhắc nhở tự động]: Yêu cầu các đồng chí vắng mặt không phép nhanh chóng phản hồi lý do với Ban Chấp hành Chi đoàn. Các đồng chí vắng có phép lưu ý chủ động cập nhật biên bản sinh hoạt. Trân trọng cảm ơn!`;

    return template;
  };

  // Dispatch message to custom webhook + trigger simulation
  const handleSendWebhookNotification = async () => {
    setIsSendingNotification(true);
    const mBody = generateNotificationMessage();

    // Replicate actual Messenger payload structure
    const payload = {
      messaging_type: "RESPONSE",
      message: { text: mBody }
    };

    // Attempt real HTTP Post dispatching alongside simulated display
    try {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), 2500); // Fail gracefully if offline or mock
      await fetch(webhook.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      clearTimeout(id);
    } catch (e) {
      // Intentionally bypassed to guarantee simulated success feedback for users without configuration
    }

    // Add chatbot message to the virtual thread
    setTimeout(() => {
      setIsSendingNotification(false);
      const now = new Date();
      const hourStr = now.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

      setSimulatedChat((prev) => [
        ...prev,
        {
          sender: `🤖 ${webhook.botName}`,
          message: mBody,
          isBot: true,
          time: hourStr
        },
        {
          sender: "Đồng chí Thùy Linh",
          message: "👍 Dạ em đã nhận được thông tin báo cáo ngày hôm nay!",
          isBot: false,
          time: hourStr,
          delay: 1500
        },
        {
          sender: "Đồng chí Hải (BCH)",
          message: "Các đồng chí vắng hôm nay chú ý kỷ luật nhé, tuần sau có đợt kiểm tra rồi.",
          isBot: false,
          time: hourStr,
          delay: 3500
        }
      ]);

      triggerToast("Đã gửi báo cáo điểm danh đến nhóm chat Messenger!");
    }, 1500);
  };

  // AI Assistant report trigger
  const fetchAiAnalysis = async (type: "daily_analysis" | "range_analysis") => {
    setIsAiLoading(true);
    setAiAnalysisResult("");

    let prompt = "";
    if (type === "daily_analysis") {
      const listExcused = members
        .filter((m) => m.active && currentDailyAt[m.id]?.status === "absent_excused")
        .map((m) => `- ${m.name} (${m.position}): vắng có phép lý do "${currentDailyAt[m.id]?.note || "Chưa cập nhật lý do"}"`);
      const listUnexcused = members
        .filter((m) => m.active && currentDailyAt[m.id]?.status === "absent_unexcused")
        .map((m) => `- ${m.name} (${m.position}): vắng không lý do`);

      prompt = `Hãy viết một bài nhận xét, biên bản đánh giá thi đua ngắn cho ngày sinh hoạt ${formatVnDate(selectedDate)} của Chi đoàn.
- Tổng số đoàn viên hoạt động: ${totalInRegistry} đồng chí.
- Số lượng có mặt: ${presentsCount}/${totalInRegistry} (${attendanceRate.toFixed(1)}%).
- Số lượng vắng có phép: ${excusedCount} đồng chí:
${listExcused.length > 0 ? listExcused.join("\n") : "Không có"}
- Số lượng vắng không phép: ${unexcusedCount} đồng chí:
${listUnexcused.length > 0 ? listUnexcused.join("\n") : "Không có"}
Hãy đưa ra bình luận dí dỏm, khích lệ công tác đoàn thanh niên, khuyên các đoàn viên vắng mặt nên chủ động cống hiến xung kích hơn. Định dạng dễ nhìn bằng Markdown, chia làm 3 mục chính: Nhận xét chung, Khích lệ & Đôn đốc, Đề xuất chỉ tiêu.`;
    } else {
      const topPresents = compiledReport
        .filter(m => m.attendanceRate >= 90)
        .map(m => `- Đồng chí ${m.name} (${m.position}): chuyên cần đạt ${m.attendanceRate.toFixed(0)}%`);
      const topAbsents = compiledReport
        .filter(m => m.unexcused > 0 || m.attendanceRate < 80)
        .map(m => `- Đồng chí ${m.name} (${m.position}): vắng ${m.unexcused} buổi không phép, ${m.excused} buổi có phép (tỉ lệ ${m.attendanceRate.toFixed(0)}%)`);

      prompt = `Hãy viết một báo cáo chuyên sâu nâng cao của ban cố vấn đoàn về tình hình chuyên cần chi đoàn từ ngày ${formatVnDate(reportStartDate)} đến ngày ${formatVnDate(reportEndDate)}.
- Thống kê tỷ lệ chuyên cần trung bình dựa trên danh sách các đồng chí sau:
${compiledReport.map(c => `- ${c.name}: có mặt ${c.present}/${c.total} buổi`).join("\n")}
- Ghi nhận những gương mặt tiêu biểu chuyên cần xuất sắc:
${topPresents.length > 0 ? topPresents.join("\n") : "Không có ai tiêu biểu"}
- Cảnh báo những đoàn viên cần rèn luyện nghiêm khắc do vắng mặt nhiều:
${topAbsents.length > 0 ? topAbsents.join("\n") : "Chi đoàn hoàn hảo, không ai lười biếng"}

Viết một văn bản hành chính đoàn chính quy bằng Markdown, chuyên nghiệp, truyền lửa, đưa ra chiến lược cụ thể để cải thiện phong trào hành động rèn luyện.`;
    }

    try {
      const response = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, type })
      });
      const data = await response.json();
      if (data.error) {
        setAiAnalysisResult(`⚠️ Không thể kết nối với cố vấn AI: ${data.error}`);
      } else {
        setAiAnalysisResult(data.text);
      }
    } catch (e: any) {
      setAiAnalysisResult(`⚠️ Lỗi hệ thống: ${e.message || "Hãy kiểm tra cài đặt GEMINI_API_KEY"}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  if (!mounted) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-900 text-slate-100">
        <div className="text-center space-y-4">
          <RefreshCw className="h-10 w-10 animate-spin mx-auto text-emerald-400" />
          <p className="font-medium text-lg tracking-wide">Đang tải dữ liệu Chi Đoàn...</p>
        </div>
      </div>
    );
  }

  return (
    <div id="app-root" className="min-h-screen pb-12 transition-colors duration-300">
      {/* Toast alert system */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900 border border-slate-700 text-emerald-400 font-medium px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3"
          >
            <Check className="h-5 w-5 bg-emerald-500/10 text-emerald-400 rounded-full p-0.5" />
            <span>{showToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- BLUE & GREEN INTEGRATED BANNER HEADER --- */}
      <header className="relative bg-gradient-to-r from-blue-700 via-teal-700 to-emerald-700 text-white overflow-hidden shadow-lg shadow-blue-500/10 mb-6">
        {/* Subtle decorative grid layer */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-4 py-6 md:py-8 flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            {/* Youth Union Emblem Replicator Badge */}
            <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/20 shadow-inner flex items-center justify-center">
              <svg className="w-12 h-12 text-white" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="50" cy="50" r="45" stroke="currentColor" strokeWidth="4" />
                <path d="M50 15L60 38H40L50 15Z" fill="#ff4d4d" />
                <path d="M50 85L40 62H60L50 85Z" fill="#ff4d4d" />
                <rect x="35" y="44" width="30" height="12" rx="2" fill="currentColor" />
                <path d="M30 50H70" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
                <circle cx="50" cy="50" r="8" fill="#ffca28" />
              </svg>
            </div>
            <div className="text-center md:text-left">
              <div className="flex flex-wrap justify-center md:justify-start items-center gap-2">
                <span className="bg-yellow-400 text-blue-900 px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider">Chi Đoàn</span>
                <span className="text-rose-100/80 text-xs font-medium uppercase tracking-wide">Đoàn TNCS Hồ Chí Minh</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight mt-1 bg-gradient-to-r from-white via-slate-100 to-emerald-100 bg-clip-text text-transparent">
                Quản lý đoàn viên
              </h1>
              <p className="text-emerald-100/80 text-sm font-medium mt-1">
                {systemConfig.agencyName || "Chi Đoàn"} | Cập nhật: {sheetsConfig.lastSyncedAt || "Chưa đồng bộ"}
              </p>
            </div>
          </div>

          {/* Clock Widget */}
          <div className="bg-black/20 backdrop-blur-md border border-white/15 rounded-2xl px-5 py-3 text-center md:text-right flex items-center md:items-start gap-4 shadow-xl">
            <div className="text-center">
              <div className="text-2xl font-black font-mono tracking-widest text-emerald-300">
                {currentTime || "08:35:45"}
              </div>
              <div className="text-white/60 text-[10px] uppercase font-bold tracking-widest flex items-center justify-center gap-1 mt-0.5">
                <Clock className="h-3 w-3 text-emerald-400" /> Hệ thống thời gian thực
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* --- MAIN PAGE LAYOUT --- */}
      <main className="max-w-7xl mx-auto px-4">
        
        {/* --- DYNAMIC STATS INSIGHT CARDS (TODAY CONTEXT) --- */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium text-xs md:text-sm">Tổng Đoàn Viên</span>
              <span className="bg-blue-100 text-blue-800 p-2 rounded-xl"><Users className="h-4 w-4" /></span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl md:text-3xl font-black text-slate-800">{totalInRegistry}</span>
              <span className="text-slate-400 text-xs uppercase font-bold">đồng chí</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium text-xs md:text-sm">Có Mặt Hôm Nay</span>
              <span className="bg-emerald-100 text-emerald-800 p-2 rounded-xl"><CheckCircle2 className="h-4 w-4" /></span>
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-2xl md:text-3xl font-black text-emerald-600">{presentsCount}</span>
              <span className="text-slate-400 text-sm">/ {totalInRegistry}</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium text-xs md:text-sm">Vắng Hôm Nay</span>
              <span className="bg-rose-100 text-rose-800 p-2 rounded-xl"><XCircle className="h-4 w-4" /></span>
            </div>
            <div className="mt-2 flex flex-col">
              <span className="text-2xl md:text-3xl font-black text-rose-600">{excusedCount + unexcusedCount}</span>
              <span className="text-slate-500 text-[10px] font-bold mt-0.5">
                ☘️ Phép: {excusedCount} | 🛑 Không phép: {unexcusedCount}
              </span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium text-xs md:text-sm">Tỷ Lệ Chuyên Cần</span>
              <span className="bg-teal-100 text-teal-800 p-2 rounded-xl"><TrendingUp className="h-4 w-4" /></span>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-1">
                <span className="text-2xl md:text-3xl font-black text-slate-800">{attendanceRate.toFixed(1)}%</span>
              </div>
              {/* Simple inline progress bar */}
              <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${attendanceRate >= 90 ? 'bg-emerald-500' : attendanceRate >= 75 ? 'bg-amber-500' : 'bg-rose-500'}`}
                  style={{ width: `${attendanceRate}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* --- TAB CONTROL AND SELECTION --- */}
        <div className="flex overflow-x-auto pb-2 scrollbar-none mb-6">
          <div className="bg-white border border-slate-200 p-1.5 rounded-2xl flex gap-1 w-full md:w-auto">
            {[
              { id: "attendance", label: "Điểm Danh", icon: Calendar },
              { id: "members", label: "Đoàn Viên", icon: Users },
              { id: "stats", label: "Thống Kê", icon: TrendingUp },
              { id: "notify", label: "Thông Báo", icon: MessageSquare },
              { id: "report", label: "Xuất Báo Cáo", icon: FileSpreadsheet },
              { id: "system", label: "Cài Đặt Hệ Thống", icon: Settings2 },
              { id: "sheets", label: "Dữ Liệu Sheets", icon: Database },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs md:text-sm transition-all whitespace-nowrap flex-1 md:flex-initial ${
                    isActive
                      ? "bg-slate-900 text-white shadow-lg shadow-slate-900/10"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* --- MAIN TAB CONTENTS --- */}
        <AnimatePresence mode="wait">
          
          {/* TAB 1: DAILY ATTENDANCE */}
          {activeTab === "attendance" && (
            <motion.div
              key="attendance"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* LEFT MAIN ACTIONS COLUMN (8 COLUMNS ON LARGE SCREENS) */}
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-white p-4 md:p-6 rounded-2xl border border-slate-200/80 shadow-sm">
                
                {/* Section header & Date adjustment panel */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">Sổ Kiểm Diện Sinh Hoạt Hàng Ngày</h2>
                    <p className="text-slate-500 text-xs">Vui lòng thay đổi ngày nếu muốn xem lịch sử hoặc điểm danh ngày khác</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button 
                      onClick={() => adjustDate(-1)} 
                      className="p-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-700 font-bold transition-all"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>

                    <div className="relative">
                      <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-4 py-2 text-xs md:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <button 
                      onClick={() => adjustDate(1)} 
                      className="p-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-700 font-bold transition-all"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>

                    <button 
                      onClick={setToday}
                      className="px-3 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs md:text-sm font-semibold transition-all"
                    >
                      Bản mới nhất
                    </button>
                  </div>
                </div>

                {/* Filters, search, and bulk operations */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-3.5 bg-slate-50 rounded-2xl mb-6">
                  {/* Search query input */}
                  <div className="relative md:col-span-5">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
                    <input
                      type="text"
                      placeholder="Tìm đoàn viên bằng họ tên, SĐT..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  {/* Position Filter */}
                  <div className="relative md:col-span-3">
                    <select
                      value={posFilter}
                      onChange={(e) => setPosFilter(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="Tất cả">Chức vụ: Tất cả</option>
                      <option value="Bí thư">Chức vụ: Bí thư</option>
                      <option value="Phó Bí thư">Chức vụ: Phó Bí thư</option>
                      <option value="Ủy viên BCH">Chức vụ: Ủy viên BCH</option>
                      <option value="Đoàn viên">Chức vụ: Đoàn viên</option>
                    </select>
                  </div>

                  {/* Bulk Actions */}
                  <div className="flex flex-wrap items-center justify-end gap-2 md:col-span-4 w-full">
                    <button
                      type="button"
                      onClick={markAllPresent}
                      className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/10 transition-all flex-1 md:flex-initial justify-center cursor-pointer"
                    >
                      <CheckCircle className="h-4 w-4" /> Có mặt tất cả
                    </button>
                  </div>
                </div>

                {/* Attendance member table / list */}
                <div className="overflow-auto max-h-[480px] pr-1 scrollbar-thin scrollbar-thumb-slate-200 scroll-smooth">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-white z-15 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
                      <tr className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                        <th className="pb-3 pt-1 pl-4">Đoàn Viên</th>
                        <th className="pb-3 pt-1 text-center">Kiểm kiểm diện</th>
                        <th className="pb-3 pt-1 pl-4">Ghi chú vắng / phản hồi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredMembers.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="text-center py-10">
                            <div className="text-slate-400 space-y-2">
                              <UserX className="h-10 w-10 mx-auto" strokeWidth={1.5} />
                              <p className="text-xs font-semibold">Không tìm thấy đoàn viên khả dụng trong bộ lọc này</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredMembers.map((m) => {
                          const status = getDailyAttendance(selectedDate)[m.id]?.status || "present";
                          const note = getDailyAttendance(selectedDate)[m.id]?.note || "";

                          let statusBadge = "";
                          if (status === "present") statusBadge = "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
                          else if (status === "absent_excused") statusBadge = "bg-amber-500/10 text-amber-600 border-amber-500/20";
                          else if (status === "absent_unexcused") statusBadge = "bg-rose-500/10 text-rose-600 border-rose-500/20";

                          return (
                            <tr key={m.id} className="hover:bg-slate-50/50 transition-colors">
                              {/* Left profile info (Without Avatar, smaller fonts) */}
                              <td className="py-2.5 pl-4">
                                <div className="flex items-center">
                                  <div>
                                    <h4 className="font-bold text-slate-800 text-[12px]">{m.name}</h4>
                                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                      <span className="text-[8.5px] text-slate-400 font-extrabold uppercase tracking-wide">
                                        SN {m.dob}
                                      </span>
                                      <span className="text-slate-300 text-[8.5px]">•</span>
                                      <span className="text-[8.5px] text-slate-400 font-extrabold uppercase">
                                        {m.gender}
                                      </span>
                                      <span className="text-slate-300 text-[8.5px]">•</span>
                                      <span className={`px-1.5 py-0.5 rounded text-[7.5px] font-extrabold border uppercase tracking-wider ${statusBadge}`}>
                                        {status === "present" ? "Có mặt" : status === "absent_excused" ? "Vắng có phép" : "Vắng KP"}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </td>

                              {/* Target action buttons (Smaller design) */}
                              <td className="py-2.5 text-center">
                                <div className="inline-flex bg-slate-100 p-0.5 rounded-lg gap-0.5 scale-90 border border-slate-200/50">
                                  <button
                                    onClick={() => updateMemberStatus(m.id, "present")}
                                    className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all flex items-center gap-1 ${
                                      status === "present"
                                        ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/10"
                                        : "text-slate-600 hover:bg-white/40"
                                    }`}
                                  >
                                    CÓ MẶT
                                  </button>
                                  <button
                                    onClick={() => updateMemberStatus(m.id, "absent_excused")}
                                    className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all flex items-center gap-1 ${
                                      status === "absent_excused"
                                        ? "bg-amber-500 text-white shadow-md shadow-amber-500/10"
                                        : "text-slate-600 hover:bg-white/40"
                                    }`}
                                  >
                                    VẮNG C.P
                                  </button>
                                  <button
                                    onClick={() => updateMemberStatus(m.id, "absent_unexcused")}
                                    className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all flex items-center gap-1 ${
                                      status === "absent_unexcused"
                                        ? "bg-rose-500 text-white shadow-md shadow-rose-500/10"
                                        : "text-slate-600 hover:bg-white/40"
                                    }`}
                                  >
                                    VẮNG K.P
                                  </button>
                                </div>
                              </td>

                              {/* Note Field input (Smaller text) */}
                              <td className="py-2.5 pr-4 pl-4 min-w-[140px]">
                                <input
                                  type="text"
                                  placeholder={status === "present" ? "Ghi chú nhanh..." : "Lý do vắng mặt..."}
                                  value={note}
                                  onChange={(e) => updateMemberNote(m.id, e.target.value)}
                                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-lg px-2 py-0.5 text-[10px] text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-400"
                                />
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

              {/* RIGHT SIDEBAR PANEL */}
              <div className="lg:col-span-1 space-y-6 text-left">
                <div className="bg-white p-4 md:p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="bg-slate-50 text-slate-700 p-2 rounded-xl border border-slate-100">
                        <History className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 text-sm md:text-base">Lịch Sử Điểm Danh</h3>
                        <p className="text-slate-500 text-[10px] font-medium">Lưu vết thời gian thực</p>
                      </div>
                    </div>
                    {history.length > 0 && (
                      <button
                        onClick={() => setShowHistoryDeleteConfirm(true)}
                        className="text-[10px] text-rose-600 hover:text-rose-700 font-bold hover:underline cursor-pointer"
                      >
                        Xóa nhật ký
                      </button>
                    )}
                  </div>

                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                    {history.length === 0 ? (
                      <div className="text-center py-10 text-slate-400">
                        <Clock className="h-8 w-8 mx-auto text-slate-300 mb-2 animate-pulse" />
                        <p className="text-xs font-semibold">Chưa có hoạt động cập nhật điểm danh nào.</p>
                        <p className="text-[10px] mt-1 text-slate-500">Mọi thao tác điểm danh và chỉnh sửa lý do sẽ lập tức tự động lưu vết tại đây.</p>
                      </div>
                    ) : (
                      history.map((h) => {
                        let statusText = "Có mặt";
                        let badgeStyle = "bg-emerald-50 text-emerald-700 border-emerald-100";
                        if (h.newStatus === "absent_excused") {
                          statusText = "Vắng phép";
                          badgeStyle = "bg-amber-50 text-amber-700 border-amber-100";
                        } else if (h.newStatus === "absent_unexcused") {
                          statusText = "Vắng KP";
                          badgeStyle = "bg-rose-50 text-rose-700 border-rose-100";
                        }

                        return (
                          <div key={h.id} className="p-3 bg-slate-50 hover:bg-slate-50/50 border border-slate-200/50 rounded-xl transition-all space-y-2 text-xs">
                            <div className="flex items-center justify-between gap-1.5 flex-wrap">
                              <span className="font-extrabold text-slate-800">{h.memberName}</span>
                              <span className={`px-2 py-0.5 rounded text-[9px] font-bold border ${badgeStyle}`}>
                                {statusText}
                              </span>
                            </div>

                            <div className="text-[11px] text-slate-600 pl-2 border-l-2 border-slate-300 space-y-1">
                              <p className="font-medium text-slate-500 text-[10px]">
                                Sinh hoạt ngày: <strong>{formatVnDate(h.date)}</strong>
                              </p>
                              {h.newNote && (
                                <p className="italic font-extrabold text-slate-705">
                                  Lý do: &quot;{h.newNote}&quot;
                                </p>
                              )}
                              {h.newStatus !== h.oldStatus && (
                                <p className="text-[10px] text-slate-400">
                                  Chuyển từ: {h.oldStatus === 'present' ? 'Có mặt' : h.oldStatus === 'absent_excused' ? 'Vắng có phép' : h.oldStatus === 'absent_unexcused' ? 'Vắng không phép' : 'Chưa điểm danh'}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center justify-between text-[9px] text-slate-400 font-bold uppercase tracking-wider pt-1 border-t border-slate-100/50">
                              <span>{h.operator}</span>
                              <span>{h.updatedAt}</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

            </div>
          </motion.div>
        )}

        {/* TAB 2: MEMBERS DIRECTORY */}
        {activeTab === "members" && (
          <motion.div
            key="members"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            <div className="bg-white p-4 md:p-6 rounded-2xl border border-slate-200/80 shadow-sm">
              
              {/* Header controls & toggling isAdding */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div className="text-left">
                  <h2 className="text-lg font-bold text-slate-800">Danh Sách Quản Lý Hồ Sơ Đoàn Viên</h2>
                  <p className="text-slate-500 text-xs">Phân hệ cập nhật thông tin hồ sơ lý lịch cá nhân đoàn viên</p>
                </div>

                <button
                  onClick={() => setIsAddingMember(!isAddingMember)}
                  className="flex items-center justify-center gap-1 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs md:text-sm font-bold transition-all shadow-lg shadow-slate-900/10 cursor-pointer"
                >
                  {isAddingMember ? (
                    <>
                      <X className="h-4 w-4" /> Đóng mẫu thêm
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" /> Khai báo đoàn viên mới
                    </>
                  )}
                </button>
              </div>

              {/* Adding new member form inside */}
              <AnimatePresence>
                {isAddingMember && (
                  <motion.form
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    onSubmit={handleAddMemberSubmit}
                    className="bg-slate-50 border border-slate-200 rounded-2xl p-4 md:p-6 overflow-hidden mb-6 text-left"
                  >
                    <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">
                      📋 Tờ khai nhập dữ liệu đoàn viên mới
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-500 uppercase">Họ và Tên *</label>
                        <input
                          type="text"
                          required
                          placeholder="Vd: Nguyễn Thị Hoa"
                          value={newMember.name}
                          onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-500 uppercase">Năm Sinh *</label>
                        <input
                          type="number"
                          required
                          placeholder="Vd: 2000"
                          value={newMember.dob}
                          onChange={(e) => setNewMember({ ...newMember, dob: Number(e.target.value) })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-500 uppercase">Giới Tính</label>
                        <select
                          value={newMember.gender}
                          onChange={(e) => setNewMember({ ...newMember, gender: e.target.value as any })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800 text-left"
                        >
                          <option value="Nam">Nam</option>
                          <option value="Nữ">Nữ</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-500 uppercase">Chức vụ trong Chi đoàn</label>
                        <select
                          value={newMember.position}
                          onChange={(e) => setNewMember({ ...newMember, position: e.target.value as any })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800 text-left"
                        >
                          <option value="Bí thư">Bí thư</option>
                          <option value="Phó Bí thư">Phó Bí thư</option>
                          <option value="Ủy viên BCH">Ủy viên BCH</option>
                          <option value="Đoàn viên">Đoàn viên</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-500 uppercase">Số Điện Thoại</label>
                        <input
                          type="tel"
                          placeholder="Vd: 0912..."
                          value={newMember.phone}
                          onChange={(e) => setNewMember({ ...newMember, phone: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-805 font-mono"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-500 uppercase">Đơn vị công tác *</label>
                        <input
                          type="text"
                          required
                          placeholder="Vd: Ban Xung Kích"
                          value={newMember.org}
                          onChange={(e) => setNewMember({ ...newMember, org: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800"
                        />
                      </div>

                      <div className="space-y-1 md:col-span-2">
                        <label className="text-[11px] font-bold text-slate-500 uppercase">Ghi chú hồ sơ *</label>
                        <textarea
                          required
                          rows={3}
                          placeholder="Thêm ghi chú / mô tả ngắn về đoàn viên"
                          value={newMember.note}
                          onChange={(e) => setNewMember({ ...newMember, note: e.target.value })}
                          className="w-full min-h-[90px] bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800 resize-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-500 uppercase">Ngày kết nạp Đoàn</label>
                        <input
                          type="date"
                          value={newMember.joinDate}
                          onChange={(e) => setNewMember({ ...newMember, joinDate: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-855 text-left"
                        />
                      </div>

                      {/* Submit additions */}
                      <div className="flex items-end justify-end md:col-span-1">
                        <button
                          type="submit"
                          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl py-2 px-4 text-xs md:text-sm font-bold shadow-md shadow-emerald-500/10 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Plus className="h-4 w-4" /> Thêm đoàn viên
                        </button>
                      </div>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* Members list table format instead of flex cards */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="w-full min-w-[750px] text-left border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                      <th className="py-3 px-4">Họ và Tên</th>
                      <th className="py-3 px-4 text-center w-20">Năm sinh</th>
                      <th className="py-3 px-4 text-center w-20">Giới tính</th>
                      <th className="py-3 px-4">Chức vụ Chi đoàn</th>
                      <th className="py-3 px-4">Đơn vị</th>
                      <th className="py-3 px-4">Ghi chú hồ sơ</th>
                      <th className="py-3 px-4">Số Điện Thoại</th>
                      <th className="py-3 px-4">Email Liên Hệ</th>
                      <th className="py-3 px-4 text-center w-36">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 divide-dashed">
                    {filteredMembers.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="text-center py-10">
                          <div className="text-slate-400 space-y-2">
                            <UserX className="h-10 w-10 mx-auto" strokeWidth={1.5} />
                            <p className="text-xs font-semibold">Không tìm thấy đoàn viên khả dụng trong danh bạ</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredMembers.map((m, index) => {
                        const isEditing = editingId === m.id;
                        const posBadge =
                          m.position === "Bí thư"
                            ? "bg-rose-50 text-rose-700 border-rose-100"
                            : m.position === "Phó Bí thư"
                            ? "bg-blue-50 text-blue-700 border-blue-100"
                            : m.position === "Ủy viên BCH"
                            ? "bg-indigo-50 text-indigo-700 border-indigo-100"
                            : "bg-slate-50 text-slate-600 border-slate-100";
                        
                        if (isEditing) {
                          return (
                            <tr key={m.id} className="bg-amber-50/40 hover:bg-amber-50/60 transition-colors">
                              <td className="py-2.5 px-4">
                                <input
                                  type="text"
                                  value={editingMember?.name || ""}
                                  onChange={(e) => setEditingMember(editingMember ? { ...editingMember, name: e.target.value } : null)}
                                  className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-805 font-bold w-full focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                              </td>
                              <td className="py-2.5 px-4 text-center">
                                <input
                                  type="number"
                                  value={editingMember?.dob || ""}
                                  onChange={(e) => setEditingMember(editingMember ? { ...editingMember, dob: Number(e.target.value) } : null)}
                                  className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-805 text-center font-mono w-20 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                              </td>
                              <td className="py-2.5 px-4 text-left">
                                <select
                                  value={editingMember?.gender || "Nam"}
                                  onChange={(e) => setEditingMember(editingMember ? { ...editingMember, gender: e.target.value as any } : null)}
                                  className="bg-white border border-slate-200 rounded-lg px-1.5 py-1 text-xs text-slate-805 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                >
                                  <option value="Nam">Nam</option>
                                  <option value="Nữ">Nữ</option>
                                </select>
                              </td>
                              <td className="py-2.5 px-4 text-left">
                                <select
                                  value={editingMember?.position || "Đoàn viên"}
                                  onChange={(e) => setEditingMember(editingMember ? { ...editingMember, position: e.target.value as any } : null)}
                                  className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-855 focus:outline-none focus:ring-2 focus:ring-emerald-500 w-full"
                                >
                                  <option value="Bí thư">Bí thư</option>
                                  <option value="Phó Bí thư">Phó Bí thư</option>
                                  <option value="Ủy viên BCH">Ủy viên BCH</option>
                                  <option value="Đoàn viên">Đoàn viên</option>
                                </select>
                              </td>
                              <td className="py-2.5 px-4 text-left">
                                <input
                                  type="text"
                                  value={editingMember?.org || ""}
                                  onChange={(e) => setEditingMember(editingMember ? { ...editingMember, org: e.target.value } : null)}
                                  className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-805 w-full focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                              </td>
                              <td className="py-2.5 px-4 text-left">
                                <input
                                  type="text"
                                  value={editingMember?.note || ""}
                                  onChange={(e) => setEditingMember(editingMember ? { ...editingMember, note: e.target.value } : null)}
                                  className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-805 w-full focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                              </td>
                              <td className="py-2.5 px-4">
                                <input
                                  type="text"
                                  value={editingMember?.phone || ""}
                                  onChange={(e) => setEditingMember(editingMember ? { ...editingMember, phone: e.target.value } : null)}
                                  className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-805 font-mono w-full focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                              </td>
                              <td className="py-2.5 px-4">
                                <input
                                  type="email"
                                  value={editingMember?.email || ""}
                                  onChange={(e) => setEditingMember(editingMember ? { ...editingMember, email: e.target.value } : null)}
                                  className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-805 font-mono w-full focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                              </td>
                              <td className="py-2.5 px-4">
                                <div className="flex gap-1.5 justify-center">
                                  <button
                                    onClick={saveEditingMember}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-2.5 py-1.5 text-[10.5px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                                  >
                                    Lưu
                                  </button>
                                  <button
                                    onClick={cancelEditing}
                                    className="border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-lg px-2.5 py-1.5 text-[10.5px] font-bold transition-all cursor-pointer"
                                  >
                                    Hủy
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        }

                        return (
                          <tr key={m.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="py-3 px-4 text-left">
                              <div className="font-extrabold text-slate-800 text-sm">{m.name}</div>
                              <div className="text-[9px] text-slate-400 font-mono">MSP: {m.id}</div>
                            </td>
                            <td className="py-3 px-4 text-center font-mono font-medium text-slate-600">{m.dob}</td>
                            <td className="py-3 px-4 text-center text-slate-600">{m.gender}</td>
                            <td className="py-3 px-4 text-left">
                              <span className={`px-2 py-1 text-[10px] font-bold border rounded-lg ${posBadge}`}>
                                {m.position}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-left">
                              <span className="text-slate-700 text-[11px] font-medium">{m.org || "Chưa khai báo"}</span>
                            </td>
                            <td className="py-3 px-4 text-left">
                              <span className="text-slate-600 text-[11px] truncate max-w-[160px] inline-block">{m.note || "-"}</span>
                            </td>
                            <td className="py-3 px-4 text-left">
                              {m.phone ? (
                                <a href={`tel:${m.phone}`} className="hover:underline font-mono font-bold text-slate-700">
                                  {m.phone}
                                </a>
                              ) : (
                                <span className="text-slate-400 italic text-[11px]">Chưa khai báo</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-left">
                              {m.email ? (
                                <span className="font-mono text-slate-600 font-medium text-[11px] truncate max-w-[150px] inline-block">{m.email}</span>
                              ) : (
                                <span className="text-slate-400 italic text-[11px]">Chưa khai báo</span>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex gap-2 justify-center">
                                <button
                                  onClick={() => startEditMember(m)}
                                  className="border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                                >
                                  <Edit2 className="h-3 w-3" /> Sửa
                                </button>
                                <button
                                  onClick={() => handleDeleteMember(m.id, m.name)}
                                  className="border border-rose-200 hover:bg-rose-50 text-rose-600 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" /> Xóa
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

            </div>
          </motion.div>
        )}

          

          {/* TAB 3: ADVANCED STATISTICS & TRENDS */}
          {activeTab === "stats" && (
            <motion.div
              key="stats"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Visual Circle Percentage & Core statistics metrics */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800 text-base mb-1">Chuyên Cần Hôm Nay</h3>
                    <p className="text-slate-500 text-xs mb-4">Biểu diễn dưới dạng tỷ lệ trọn vẹn của buổi sinh hoạt hiện tại</p>
                  </div>

                  {/* Circular visual donut drawn with SVG */}
                  <div className="relative h-44 w-44 mx-auto my-3 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      {/* Trail path */}
                      <circle cx="50" cy="50" r="40" stroke="#f1f5f9" strokeWidth="8" fill="transparent" />
                      {/* Active path */}
                      <circle 
                        cx="50" 
                        cy="50" 
                        r="40" 
                        stroke="#059669" 
                        strokeWidth="8" 
                        fill="transparent" 
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 40}
                        strokeDashoffset={2 * Math.PI * 40 * (1 - attendanceRate / 100)}
                        className="transition-all duration-1000 ease-out"
                      />
                    </svg>
                    <div className="absolute text-center space-y-0.5">
                      <div className="text-3xl font-black text-slate-800 font-mono">
                        {attendanceRate.toFixed(1)}%
                      </div>
                      <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Tỷ lệ có mặt</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs border-t border-slate-100 pt-4 mt-2">
                    <div className="space-y-0.5">
                      <div className="font-bold text-emerald-600 font-mono">{presentsCount}</div>
                      <div className="text-[9px] text-slate-400 font-medium uppercase">Học chính</div>
                    </div>
                    <div className="space-y-0.5 border-x border-slate-100">
                      <div className="font-bold text-amber-500 font-mono">{excusedCount}</div>
                      <div className="text-[9px] text-slate-400 font-medium uppercase">Vắng có phép</div>
                    </div>
                    <div className="space-y-0.5">
                      <div className="font-bold text-rose-500 font-mono">{unexcusedCount}</div>
                      <div className="text-[9px] text-slate-400 font-medium uppercase">Vắng không phép</div>
                    </div>
                  </div>
                </div>

                {/* SVG 7-Day Trend Graph Representation */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm lg:col-span-2 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800 text-base mb-1">XU HƯỚNG CHUYÊN CẦN 5 PHIÊN GẦN NHẤT (%)</h3>
                    <p className="text-slate-500 text-xs mb-4">
                      Theo dõi hiệu quả kỷ luật điểm danh kéo dài từ ngày {formatVnDate("2026-06-11")}
                    </p>
                  </div>

                  {/* SVG Line Graph Implementation */}
                  <div className="w-full h-44 mt-3">
                    <svg className="w-full h-full" viewBox="0 0 500 150">
                      {/* Horizontal Helper grid lines */}
                      <line x1="40" y1="20" x2="480" y2="20" stroke="#f1f5f9" strokeDasharray="3" />
                      <line x1="40" y1="55" x2="480" y2="55" stroke="#f1f5f9" strokeDasharray="3" />
                      <line x1="40" y1="90" x2="480" y2="90" stroke="#f1f5f9" strokeDasharray="3" />
                      <line x1="40" y1="125" x2="480" y2="125" stroke="#e2e8f0" />

                      {/* Coordinates: 
                          X offsets: 2026-06-11 is at 45, 12 is at 150, 13 is at 255, 14 is at 360, 15 is at 465.
                          Y offsets based on rates: 
                            11: 10/12 present (83.3%) -> Y = 125 - 0.833 * 105 = 37
                            12: 10/12 present (83.3%) -> Y = 125 - 0.833 * 105 = 37
                            13: 12/12 present (100.0%) -> Y = 125 - 1 * 105 = 20
                            14: 11/12 present (91.6%) -> Y = 125 - 0.916 * 105 = 28
                            15: 10/12 present (83.3%) -> Y = 125 - 0.83 * 105 = 37
                      */}
                      
                      {/* Gradient fill underneath */}
                      <defs>
                        <linearGradient id="chart-gradle" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.2" />
                          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      <path 
                        d="M 45 125 L 45 37 L 150 37 L 255 20 L 360 28 L 465 37 L 465 125 Z" 
                        fill="url(#chart-gradle)" 
                      />

                      {/* Line connecting points */}
                      <path 
                        d="M 45 37 L 150 37 L 255 20 L 360 28 L 465 37" 
                        fill="none" 
                        stroke="#0ea5e9" 
                        strokeWidth="3.5" 
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />

                      {/* Coordinate Circles & Text markers */}
                      {[
                        { x: 45, y: 37, val: "83.3%", date: "11/06" },
                        { x: 150, y: 37, val: "83.3%", date: "12/06" },
                        { x: 255, y: 20, val: "100%", date: "13/06" },
                        { x: 360, y: 28, val: "91.6%", date: "14/06" },
                        { x: 465, y: 37, val: "83.3%", date: "15/06" },
                      ].map((p, i) => (
                        <g key={i}>
                          <circle cx={p.x} cy={p.y} r="5" fill="#ffffff" stroke="#0ea5e9" strokeWidth="2.5" />
                          <text x={p.x} y={p.y - 10} fill="#0284c7" fontSize="10" fontWeight="bold" textAnchor="middle">
                            {p.val}
                          </text>
                          <text x={p.x} y="142" fill="#64748b" fontSize="9" fontWeight="bold" textAnchor="middle">
                            {p.date}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                </div>

              </div>

              {/* STATS SECOND ROW: BOTTOM RANKINGS & AI CO-VÂN INTEGRATION */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Ranking box */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
                  <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Award className="h-4 w-4 text-emerald-600" /> Bảng gương mẫu rèn luyện (11/06 - 16/06)
                  </h3>

                  <div className="space-y-3.5">
                    {/* Exquisite Top presents */}
                    <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl space-y-2">
                      <div className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                        🌟 Đồng chí tiêu biểu (Có mặt 100%)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {compiledReport
                          .filter((m) => m.attendanceRate === 100)
                          .map((m) => (
                            <span key={m.id} className="bg-white border border-emerald-200 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-bold">
                              {m.name} ({m.position})
                            </span>
                          ))}
                      </div>
                    </div>

                    {/* Exquisite Top Absentees to trace */}
                    <div className="p-3 bg-rose-500/5 border border-rose-500/10 rounded-xl space-y-2">
                      <div className="text-xs font-bold text-rose-800 flex items-center gap-1">
                        ⚠️ Cần chú ý rèn luyện (Có số ngày vắng)
                      </div>
                      <div className="divide-y divide-rose-500/5">
                        {compiledReport
                          .filter((m) => m.excused > 0 || m.unexcused > 0)
                          .sort((a, b) => b.unexcused - a.unexcused)
                          .slice(0, 3)
                          .map((m) => (
                            <div key={m.id} className="flex justify-between items-center py-1.5 text-xs">
                              <span className="font-extrabold text-slate-700">{m.name} ({m.position})</span>
                              <span className="text-rose-600 font-bold font-mono">
                                Vắng có phép: {m.excused} | Không phép: {m.unexcused}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* AI Advisor Assistant Terminal! */}
                <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-slate-100 p-6 rounded-2xl border border-slate-800 shadow-2xl relative overflow-hidden flex flex-col justify-between">
                  {/* Decorative background visual elements */}
                  <div className="absolute top-0 right-0 h-40 w-40 bg-teal-500/10 blur-3xl rounded-full" />
                  
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-slate-100 text-sm uppercase tracking-wide flex items-center gap-2">
                        <Sparkles className="h-4.5 w-4.5 text-emerald-400 animate-pulse" /> Trợ Lý Cố Vấn Đoàn AI
                      </h3>
                      <span className="bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 px-2 py-0.5 rounded-[6px] text-[10px] font-bold font-mono">
                        Powered by Gemini 3.5
                      </span>
                    </div>

                    <p className="text-slate-300 text-xs leading-relaxed mb-4">
                      Tự động phân tích toàn bộ cuốn sổ điểm danh điểm số của chi đoàn và tổng hợp thành nội dung nhận xét thi đua cách mạng đầy truyền cảm hứng.
                    </p>

                    {/* AI output space */}
                    {aiAnalysisResult ? (
                      <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-xl text-xs text-slate-200 mt-2 max-h-[160px] overflow-y-auto whitespace-pre-line leading-relaxed scrollbar-thin">
                        {aiAnalysisResult}
                      </div>
                    ) : (
                      <div className="border border-dashed border-slate-800 rounded-xl p-8 text-center text-slate-500 text-xs mt-2">
                        {isAiLoading ? (
                          <div className="space-y-2">
                            <RefreshCw className="h-6 w-6 animate-spin text-emerald-400 mx-auto" />
                            <p className="text-emerald-300 font-bold">Cố vấn AI đang phân tích dữ liệu chuyên cần...</p>
                          </div>
                        ) : (
                          <p>Chưa có phân tích nào được tạo. Chọn một nút dưới đây để bắt đầu.</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Operational triggers */}
                  <div className="flex gap-2 mt-4 pt-3 border-t border-slate-800/80">
                    <button
                      onClick={() => fetchAiAnalysis("daily_analysis")}
                      disabled={isAiLoading}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold py-2 rounded-xl text-xs transition-all flex items-center justify-center gap-1 shadow-lg shadow-emerald-990/25 cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Báo cáo ngày
                    </button>
                    <button
                      onClick={() => fetchAiAnalysis("range_analysis")}
                      disabled={isAiLoading}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold py-2 rounded-xl text-xs transition-all flex items-center justify-center gap-1 shadow-lg shadow-blue-990/25 cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Báo cáo giai đoạn
                    </button>
                    {aiAnalysisResult && (
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(aiAnalysisResult);
                          triggerToast("Đã sao chép nhận xét của AI!");
                        }}
                        className="px-3 py-2 border border-slate-700 hover:bg-slate-800 bg-white/5 rounded-xl text-xs font-bold"
                        title="Sao chép nội dung"
                      >
                        Sao chép
                      </button>
                    )}
                  </div>
                </div>

              </div>
            </motion.div>
          )}

          {/* TAB 4: WEBHOOK NOTIFICATIONS MESSENGER SIMULATOR */}
          {activeTab === "notify" && (
            <motion.div
              key="notify"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              
              {/* Webhook Configuration and Generated template */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm lg:col-span-7 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="font-extrabold text-slate-800 text-base mb-1">Thiết Lập Thông Báo Nhắc Nhở Tự Động</h3>
                  <p className="text-slate-500 text-xs">Cấu hình liên kết webhook của nhóm chat Messenger và xem biểu mẫu gửi</p>
                </div>

                {/* Inline Configuration Box */}
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 border-b border-slate-200 pb-1.5">
                    <Settings className="h-3.5 w-3.5 text-blue-600" /> Cài đặt cổng truyền tin
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">Messenger Webhook URL</label>
                      <input
                        type="text"
                        value={webhook.webhookUrl}
                        onChange={(e) => {
                          const conf = { ...webhook, webhookUrl: e.target.value };
                          setWebhook(conf);
                          localStorage.setItem("union_webhook", JSON.stringify(conf));
                        }}
                        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Tên Nhóm Chat</label>
                        <input
                          type="text"
                          value={webhook.groupName}
                          onChange={(e) => {
                            const conf = { ...webhook, groupName: e.target.value };
                            setWebhook(conf);
                            localStorage.setItem("union_webhook", JSON.stringify(conf));
                          }}
                          className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Tên Bot Gửi</label>
                        <input
                          type="text"
                          value={webhook.botName}
                          onChange={(e) => {
                            const conf = { ...webhook, botName: e.target.value };
                            setWebhook(conf);
                            localStorage.setItem("union_webhook", JSON.stringify(conf));
                          }}
                          className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Message preview block */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-600">Nội dung báo cáo mẫu sẽ gửi:</label>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(generateNotificationMessage());
                        triggerToast("Đã copy báo cáo điểm danh!");
                      }}
                      className="text-xs font-bold text-blue-600 hover:underline"
                    >
                      Bản sao chép nhanh
                    </button>
                  </div>
                  <div className="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs font-mono whitespace-pre-wrap max-h-[220px] overflow-y-auto leading-relaxed border border-slate-950">
                    {generateNotificationMessage()}
                  </div>
                </div>

                {/* Main Dispatch button */}
                <button
                  onClick={handleSendWebhookNotification}
                  disabled={isSendingNotification}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white py-3 rounded-xl text-xs md:text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/10 cursor-pointer"
                >
                  {isSendingNotification ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" /> Đang định cấu hình & truyền đẩy...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 animate-bounce" /> Đẩy thông báo tự động đến Nhóm chat (Messenger)
                    </>
                  )}
                </button>
              </div>

              {/* VIRTUAL MESSENGER PHONE SIMULATOR FOR ENGAGEMENT */}
              <div className="lg:col-span-5 flex justify-center">
                <div className="w-full max-w-[340px] bg-slate-100 border-4 border-slate-300 rounded-[36px] shadow-2xl relative overflow-hidden flex flex-col justify-between h-[520px]">
                  
                  {/* Phone Speaker & Notch camera */}
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 bg-slate-300 w-28 h-4 rounded-b-2xl z-20 flex justify-center items-center">
                    <div className="bg-black/40 h-1 w-8 rounded-full" />
                  </div>

                  {/* Simulated Messenger App Header */}
                  <div className="bg-white border-b border-slate-200 pt-5 pb-2.5 px-4 text-center shadow-sm relative z-10 flex items-center justify-between">
                    <Smartphone className="h-4 w-4 text-slate-400" />
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-800 line-clamp-1 truncate max-w-[180px]">
                        💬 {webhook.groupName}
                      </h4>
                      <p className="text-[9px] text-emerald-500 font-bold uppercase tracking-wider">● Đang hoạt động</p>
                    </div>
                    <div className="w-4 h-4 rounded-full bg-slate-200" />
                  </div>

                  {/* Simulated Chat Bubble Feed space */}
                  <div className="flex-1 bg-slate-50 p-3 overflow-y-auto space-y-3 scrollbar-none flex flex-col">
                    {simulatedChat.map((msg, i) => {
                      const isBot = msg.isBot;
                      return (
                        <div
                          key={i}
                          className={`flex flex-col max-w-[85%] ${isBot ? "self-start" : "self-end items-end"}`}
                        >
                          <span className="text-[8px] text-slate-400 font-bold mb-0.5 px-1 truncate max-w-[120px]">
                            {msg.sender}
                          </span>
                          <div
                            className={`p-2.5 rounded-2xl text-[11px] leading-relaxed shadow-sm ${
                              isBot
                                ? "bg-white border border-slate-200 text-slate-800 rounded-tl-none font-sans whitespace-pre-wrap"
                                : "bg-blue-500 text-white rounded-tr-none font-medium"
                            }`}
                          >
                            {msg.message}
                          </div>
                          <span className="text-[7px] text-slate-400 mt-0.5 px-1 font-mono">{msg.time}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Bottom input simulation block */}
                  <div className="bg-white border-t border-slate-200 p-2 text-center text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                    🔇 Đóng tương tác nhóm truyền tải
                  </div>
                </div>
              </div>

            </motion.div>
          )}

          {/* TAB 5: RANGE REPORT COMPILER & ACTIONS */}
          {activeTab === "system" && (
            <motion.div
              key="system"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm">
                <div className="flex flex-col md:flex-row justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">Cấu Hình Chung Hệ Thống</h2>
                    <p className="text-slate-500 text-xs">Thiết lập thông tin chung dùng cho báo cáo và in ấn</p>
                  </div>
                  <div className="self-start text-slate-500 text-xs">Lưu trữ trên trình duyệt, có thể chỉnh sửa bất cứ lúc nào</div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="space-y-1 text-sm">
                      <label className="block text-slate-600 font-bold text-xs uppercase tracking-wide">Tên cơ quan / Chi đoàn</label>
                      <input
                        type="text"
                        value={systemConfig.agencyName}
                        onChange={(e) => saveSystemConfig({ ...systemConfig, agencyName: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        placeholder="Chi Đoàn Khối Cơ Quan"
                      />
                    </div>

                    <div className="space-y-1 text-sm">
                      <label className="block text-slate-600 font-bold text-xs uppercase tracking-wide">Địa điểm hoạt động</label>
                      <input
                        type="text"
                        value={systemConfig.activityLocation}
                        onChange={(e) => saveSystemConfig({ ...systemConfig, activityLocation: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        placeholder="Hà Nội"
                      />
                    </div>

                    <div className="space-y-1 text-sm">
                      <label className="block text-slate-600 font-bold text-xs uppercase tracking-wide">Tên Bí thư Chi đoàn</label>
                      <input
                        type="text"
                        value={systemConfig.secretaryName}
                        onChange={(e) => saveSystemConfig({ ...systemConfig, secretaryName: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        placeholder="Đỗ Văn Đạt"
                      />
                    </div>

                    <div className="space-y-1 text-sm">
                      <label className="block text-slate-600 font-bold text-xs uppercase tracking-wide">Người phụ trách hệ thống</label>
                      <input
                        type="text"
                        value={systemConfig.systemOwner}
                        onChange={(e) => saveSystemConfig({ ...systemConfig, systemOwner: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        placeholder="Ban Chấp hành Chi Đoàn"
                      />
                    </div>

                    <div className="space-y-1 text-sm">
                      <label className="block text-slate-600 font-bold text-xs uppercase tracking-wide">URL Logo (tùy chọn)</label>
                      <input
                        type="url"
                        value={systemConfig.logoUrl}
                        onChange={(e) => saveSystemConfig({ ...systemConfig, logoUrl: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        placeholder="https://.../logo.png"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="text-slate-700 text-sm font-bold">Xem trước thông tin chung</div>
                      <div className="space-y-3 text-sm text-slate-600">
                        <div>
                          <span className="font-semibold text-slate-800">Tên cơ quan:</span> {systemConfig.agencyName}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-800">Địa điểm:</span> {systemConfig.activityLocation}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-800">Bí thư Chi đoàn:</span> {systemConfig.secretaryName}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-800">Người phụ trách:</span> {systemConfig.systemOwner}
                        </div>
                      </div>
                    </div>
                    {systemConfig.logoUrl ? (
                      <div className="mt-6 p-4 rounded-3xl bg-white border border-slate-200 shadow-sm flex items-center justify-center">
                        <img src={systemConfig.logoUrl} alt="Logo hệ thống" className="max-h-24 object-contain" />
                      </div>
                    ) : (
                      <div className="mt-6 p-4 rounded-3xl bg-slate-100 border border-dashed border-slate-300 text-slate-500 text-center text-sm">
                        Chưa có logo. Dán URL ảnh vào ô trên để hiển thị.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>

          )}

          {activeTab === "report" && (
            <motion.div
              key="report"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              <div className="bg-white p-4 md:p-6 rounded-2xl border border-slate-200/80 shadow-sm">
                
                {/* Header configuration info */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 border-b border-slate-150 pb-5">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">Bộ Lọc Trích Xuất Báo Cáo Chuyên Cần</h2>
                    <p className="text-slate-500 text-xs">Phục vụ xuất nộp báo cáo kiểm điểm định kỳ cho ban chấp hành đoàn cấp trên</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Từ ngày</span>
                      <input
                        type="date"
                        value={reportStartDate}
                        onChange={(e) => setReportStartDate(e.target.value)}
                        className="bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-3 py-1.5 text-xs focus:outline-none"
                      />
                    </div>
                    
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Đến ngày</span>
                      <input
                        type="date"
                        value={reportEndDate}
                        onChange={(e) => setReportEndDate(e.target.value)}
                        className="bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-3 py-1.5 text-xs focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Operations control triggers */}
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-slate-50 p-4 rounded-2xl mb-6">
                  <div className="text-sm font-semibold text-slate-700 text-center md:text-left">
                    📊 Tổng hợp từ ngày <span className="text-blue-600 font-bold">{formatVnDate(reportStartDate)}</span> đến <span className="text-blue-600 font-bold">{formatVnDate(reportEndDate)}</span>
                  </div>

                  <div className="flex flex-wrap gap-2 w-full md:w-auto">
                    <button
                      onClick={handleExportCSV}
                      className="flex-1 md:flex-initial flex items-center justify-center gap-1 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs md:text-sm font-bold shadow-md shadow-slate-900/10 transition-all cursor-pointer"
                    >
                      <FileSpreadsheet className="h-4.5 w-4.5" /> Tải báo cáo Excel CSV
                    </button>
                    <button
                      onClick={() => setShowPrintModal(true)}
                      className="flex-1 md:flex-initial flex items-center justify-center gap-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs md:text-sm font-bold shadow-md shadow-blue-500/10 transition-all cursor-pointer"
                    >
                      <Printer className="h-4.5 w-4.5" /> Xem bản In chính thức
                    </button>
                  </div>
                </div>

                {/* Render compile preview stats */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-150 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                        <th className="pb-3 pl-4">Họ và tên</th>
                        <th className="pb-3 text-center">Tổng buổi</th>
                        <th className="pb-3 text-center text-emerald-600">Có mặt</th>
                        <th className="pb-3 text-center text-amber-500">Vắng CP</th>
                        <th className="pb-3 text-center text-rose-500">Vắng KP</th>
                        <th className="pb-3 pr-4 text-right">Tỷ lệ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {compiledReport.map((m) => {
                        return (
                          <tr key={m.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="py-3.5 pl-4">
                              <div>
                                <h4 className="font-bold text-slate-800 text-sm">{m.name}</h4>
                                <span className="text-[10px] text-slate-400 font-bold uppercase">
                                  {m.position}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 text-center font-bold text-slate-600 font-mono">
                              {m.total}
                            </td>
                            <td className="py-3.5 text-center font-bold text-emerald-600 font-mono">
                              {m.present}
                            </td>
                            <td className="py-3.5 text-center font-bold text-amber-500 font-mono">
                              {m.excused}
                            </td>
                            <td className="py-3.5 text-center font-bold text-rose-500 font-mono">
                              {m.unexcused}
                            </td>
                            <td className="py-3.5 pr-4 text-right">
                              <div className="flex flex-col items-end">
                                <span className="font-bold font-mono text-sm text-slate-800">{m.attendanceRate.toFixed(1)}%</span>
                                <div className="w-20 bg-slate-100 rounded-full h-1 mt-1 overflow-hidden">
                                  <div 
                                    className={`h-full rounded-full ${m.attendanceRate >= 90 ? 'bg-emerald-500' : m.attendanceRate >= 70 ? 'bg-amber-500' : 'bg-rose-500'}`}
                                    style={{ width: `${m.attendanceRate}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* --- FORMAL PRINTABLE REPORT MODAL --- */}
      <AnimatePresence>
        {showPrintModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-center items-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-300 shadow-2xl p-6 md:p-10 flex flex-col justify-between"
            >
              
              {/* Modal controls */}
              <div className="flex justify-between items-center bg-slate-100 p-3 rounded-2xl mb-6">
                <span className="text-xs font-bold text-slate-600">Bản in tài liệu Chi Đoàn</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      if (typeof window !== "undefined") {
                        window.print();
                      }
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="h-4 w-4" /> Kích hoạt lệnh in
                  </button>
                  <button
                    onClick={() => setShowPrintModal(false)}
                    className="p-2 bg-slate-200 hover:bg-slate-300 rounded-xl text-slate-700 font-bold"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Printable visual frame formatted precisely to standard VN admin form */}
              <div id="print-area" className="bg-white border p-6 md:p-8 text-black font-serif leading-relaxed text-sm">
                
                <div className="grid grid-cols-2 mb-6 items-start">
                  <div className="text-center font-serif">
                    <h5 className="font-extrabold uppercase text-[11px]">Đoàn TNCS Hồ Chí Minh</h5>
                    <h5 className="font-extrabold uppercase text-[11px] underline underline-offset-4">{systemConfig.agencyName}</h5>
                    <p className="text-[10px] uppercase mt-1">{systemConfig.activityLocation}</p>
                  </div>
                  <div className="text-center font-serif">
                    <h5 className="font-extrabold uppercase text-[11px]">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</h5>
                    <h5 className="font-bold text-[11px] underline underline-offset-4">Độc lập - Tự do - Hạnh phúc</h5>
                  </div>
                </div>

                <div className="text-right text-[11px] italic mb-6">
                  {systemConfig.activityLocation}, Ngày 16 tháng 06 năm 2026
                </div>

                <div className="text-center space-y-1 my-6">
                  <h3 className="text-lg font-black uppercase tracking-wider">BÁO CÁO KIỂM DIỆN CHUYÊN CẦN ĐOÀN VIÊN</h3>
                  <p className="text-xs italic">
                    (Phát sinh từ phạm kỳ ngày: {formatVnDate(reportStartDate)} đến: {formatVnDate(reportEndDate)})
                  </p>
                </div>

                <p className="text-xs text-justify mb-4 indent-8">
                  Kính gửi Ban Thường vụ Đoàn Xã và đại hội các đồng chí đoàn viên. Căn cứ sổ ghi chép hồ sơ sinh hoạt trực tuyến cách mạng của Chi đoàn Khối cơ quan, BCH Chi đoàn xin báo cáo tổng hợp tỷ lệ chuyên cần định kỳ như sau:
                </p>

                {/* Print structured Table */}
                <table className="w-full text-left border-collapse border border-black text-xs my-4">
                  <thead>
                    <tr className="bg-slate-100/50">
                      <th className="border border-black p-2 font-bold text-center">STT</th>
                      <th className="border border-black p-2 font-bold">Họ và Tên đoàn viên</th>
                      <th className="border border-black p-2 font-bold text-center">Chức danh</th>
                      <th className="border border-black p-2 font-bold text-center">Tổng phân kỳ</th>
                      <th className="border border-black p-2 font-bold text-center">Có mặt</th>
                      <th className="border border-black p-2 font-bold text-center">Có phép</th>
                      <th className="border border-black p-2 font-bold text-center">Không phép</th>
                      <th className="border border-black p-2 font-bold text-center">Tỷ lệ dứt điểm</th>
                    </tr>
                  </thead>
                  <tbody>
                    {compiledReport.map((m, idx) => (
                      <tr key={m.id}>
                        <td className="border border-black p-2 text-center">{idx + 1}</td>
                        <td className="border border-black p-2 font-bold">{m.name}</td>
                        <td className="border border-black p-2 text-center">{m.position}</td>
                        <td className="border border-black p-2 text-center font-mono">{m.total}</td>
                        <td className="border border-black p-2 text-center font-mono">{m.present}</td>
                        <td className="border border-black p-2 text-center font-mono">{m.excused}</td>
                        <td className="border border-black p-2 text-center font-mono">{m.unexcused}</td>
                        <td className="border border-black p-2 text-center font-bold font-mono">{m.attendanceRate.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="grid grid-cols-2 mt-12 text-center gap-6 text-xs">
                  <div>
                    <span className="italic">Người kiểm diện sao lục</span>
                    <div className="font-extrabold uppercase mt-12">{webhook.botName}</div>
                  </div>
                  <div>
                    <span className="font-bold">TM. {systemConfig.systemOwner}</span><br/>
                    <span className="italic font-normal">Bí thư Chi đoàn</span>
                    <div className="font-extrabold uppercase mt-12">{systemConfig.secretaryName}</div>
                  </div>
                </div>

              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

          {/* TAB 6: GOOGLE SHEETS DATABASE REPLICATOR */}
          {activeTab === "sheets" && (
            <motion.div
              key="sheets"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              {/* Main settings panel */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Left controls: config properties */}
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-white p-5 md:p-6 rounded-2xl border border-slate-200/80 shadow-sm relative overflow-hidden">
                    {/* Background visual cue decoration */}
                    <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-green-50 to-transparent rounded-full -mr-6 -mt-6 pointer-events-none" />
                    
                    <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
                      <div className="bg-emerald-50 text-emerald-600 p-3 rounded-2xl border border-emerald-100 shadow-inner">
                        <FileSpreadsheet className="h-6 w-6" />
                      </div>
                      <div>
                        <h2 className="text-base md:text-lg font-bold text-slate-800">Cấu Hình Cơ Sở Dữ Liệu Google Sheets</h2>
                        <p className="text-[#64748b] text-xs">Thay thế dữ liệu demo bằng hệ thống bảng tính Google Sheets lưu trữ lâu bền</p>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      {/* Connection status card */}
                      <div className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        sheetsConfig.isConnected 
                          ? "bg-emerald-50/50 border-emerald-200/60 text-emerald-950" 
                          : "bg-slate-50 border-slate-200 text-slate-700"
                      }`}>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Trạng thái kết nối</span>
                          <span className="flex items-center gap-1.5 text-xs font-bold">
                            <span className={`h-2.5 w-2.5 rounded-full ${sheetsConfig.isConnected ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`} />
                            {sheetsConfig.isConnected ? `ĐÃ KẾT NỐI (ID: ${sheetsConfig.spreadsheetId || "N/A"})` : "CHƯA KẾT NỐI (DÙNG DỮ LIỆU DEMO CỤC BỘ)"}
                          </span>
                          {sheetsConfig.lastSyncedAt && (
                            <span className="text-[10.5px] text-slate-500 block mt-1 font-medium italic">
                              Đồng bộ lần cuối: {sheetsConfig.lastSyncedAt}
                            </span>
                          )}
                        </div>
                        
                        <div className="flex gap-2">
                          {sheetsConfig.isConnected && (
                            <button
                              type="button"
                              onClick={() => {
                                const reset = { ...DEFAULT_SHEETS_CONFIG };
                                setSheetsConfig(reset);
                                localStorage.removeItem("union_sheets_config");
                                triggerToast("🔄 Đã ngắt kết nối Google Sheets, trở về dữ liệu Demo.");
                              }}
                              className="text-[11px] font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-4 py-2 rounded-xl border border-rose-200/50 transition-all cursor-pointer"
                            >
                              Ngắt kết nối
                            </button>
                          )}
                        </div>
                      </div>
                      
                      {/* Form link input */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 block text-left">Đường dẫn Google Sheet (Spreadsheet URL):</label>
                        <input
                          type="text"
                          value={sheetsConfig.spreadsheetUrl}
                          onChange={(e) => {
                            const url = e.target.value;
                            const next = { ...sheetsConfig, spreadsheetUrl: url, spreadsheetId: extractSpreadsheetId(url) };
                            setSheetsConfig(next);
                            localStorage.setItem("union_sheets_config", JSON.stringify(next));
                          }}
                          placeholder="https://docs.google.com/spreadsheets/d/.../edit"
                          className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-4 py-3 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all font-mono"
                        />
                        <p className="text-slate-400 text-[10.5px] leading-relaxed text-left">
                          ⚠️ Đảm bảo bạn đã chia sẻ Sheet ở dạng <strong>&quot;Bất kỳ ai có liên kết đều có quyền xem (Anyone with the link can view)&quot;</strong> để hệ thống có thể đọc nạp dữ liệu đoàn viên vào phần mềm.
                        </p>
                      </div>

                      {/* Gas Webhook Endpoint Input */}
                      <div className="space-y-1.5 pt-2">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-slate-700 block text-left">Link Apps Script Webhook (Để đồng bộ lưu ngược lại):</label>
                          <button
                            type="button"
                            onClick={() => setShowScriptModal(true)}
                            className="text-blue-600 hover:text-blue-700 text-[11px] font-bold underline flex items-center gap-1 cursor-pointer"
                          >
                            <FileCode className="h-3 w-3" /> Lấy mã Apps Script
                          </button>
                        </div>
                        <input
                          type="text"
                          value={sheetsConfig.appsScriptUrl}
                          onChange={(e) => {
                            const url = e.target.value;
                            const next = { ...sheetsConfig, appsScriptUrl: url };
                            setSheetsConfig(next);
                            localStorage.setItem("union_sheets_config", JSON.stringify(next));
                          }}
                          placeholder="https://script.google.com/macros/s/.../exec"
                          className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-4 py-3 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-mono"
                        />
                        <p className="text-slate-400 text-[10.5px] leading-relaxed text-left">
                          💡 Liên kết này giúp bạn đồng bộ hóa và lưu mọi cập nhật điểm danh, thêm/sửa đoàn viên ngược trở lại Google Sheets trực tiếp từ phần mềm.
                        </p>
                      </div>
                      
                      {/* Connection Actions buttons */}
                      <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-100 justify-start">
                        <button
                          type="button"
                          disabled={isSyncingSheets || !sheetsConfig.spreadsheetUrl}
                          onClick={() => syncFromSheets()}
                          className="flex items-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-all text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/10 cursor-pointer"
                        >
                          {isSyncingSheets ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                          ) : (
                            <CloudDownload className="h-4 w-4" />
                          )}
                          Nạp dữ liệu từ Google Sheets
                        </button>
                        
                        <button
                          type="button"
                          disabled={isSyncingSheets || !sheetsConfig.appsScriptUrl}
                          onClick={() => syncToSheets()}
                          className="flex items-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-all text-white text-xs font-bold rounded-xl shadow-md shadow-blue-600/10 cursor-pointer"
                        >
                          {isSyncingSheets ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                          ) : (
                            <CloudUpload className="h-4 w-4" />
                          )}
                          Đồng bộ ghi đè lên Sheets
                        </button>

                        <button
                          type="button"
                          onClick={() => downloadTemplateCsv()}
                          className="flex items-center gap-1.5 px-4 py-3 hover:bg-slate-100 hover:text-slate-900 transition-all text-slate-705 text-xs font-bold rounded-xl border border-slate-200 cursor-pointer text-slate-700"
                        >
                          Tải Mẫu Excel / CSV
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right controls: Tutorial card */}
                <div className="bg-slate-900 text-slate-100 p-5 md:p-6 rounded-2xl border border-slate-800 shadow-xl space-y-4">
                  <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3 justify-start">
                    <Settings2 className="h-5 w-5 text-emerald-400" />
                    <h3 className="font-bold text-sm md:text-base">Các Bước Thiết Lập 3 Phút</h3>
                  </div>

                  <ol className="space-y-4 text-xs text-slate-300 text-left">
                    <li className="flex gap-2.5">
                      <span className="font-mono font-bold bg-slate-800 border border-slate-700 text-emerald-400 h-6 w-6 rounded-lg flex items-center justify-center shrink-0">1</span>
                      <div>
                        <strong className="text-white block font-semibold mb-0.5">Tạo Google Spreadsheet</strong>
                        <span>Chuẩn bị bảng tính Google Sheet mới của riêng bạn hoặc nhấn tải mẫu CSV để import.</span>
                      </div>
                    </li>
                    <li className="flex gap-2.5">
                      <span className="font-mono font-bold bg-slate-800 border border-slate-700 text-emerald-400 h-6 w-6 rounded-lg flex items-center justify-center shrink-0">2</span>
                      <div>
                        <strong className="text-white block font-semibold mb-0.5">Đặt tên 2 Trang tính (Tabs):</strong>
                        <div className="flex flex-col gap-0.5 bg-slate-950/65 font-mono p-2 rounded-lg text-[10.5px] border border-slate-800 text-emerald-300 mt-1 space-y-0.5">
                          <div>• &quot;Danh sách Đoàn viên&quot;</div>
                          <div>• &quot;Điểm danh&quot;</div>
                        </div>
                      </div>
                    </li>
                    <li className="flex gap-2.5">
                      <span className="font-mono font-bold bg-slate-800 border border-slate-700 text-emerald-400 h-6 w-6 rounded-lg flex items-center justify-center shrink-0">3</span>
                      <div>
                        <strong className="text-white block font-semibold mb-0.5">Cấu hình Apps Script Web App</strong>
                        <span> Nhấn <strong className="text-blue-400 underline cursor-pointer" onClick={() => setShowScriptModal(true)}>&quot;Lấy mã Apps Script&quot;</strong>, dán vào Tiện ích mở rộng Google Sheets và Triển khai làm Ứng dụng Web. </span>
                      </div>
                    </li>
                    <li className="flex gap-2.5">
                      <span className="font-mono font-bold bg-slate-800 border border-slate-700 text-emerald-400 h-6 w-6 rounded-lg flex items-center justify-center shrink-0">4</span>
                      <div>
                        <strong className="text-white block font-semibold mb-0.5">Bắt đầu đồng bộ tự động</strong>
                        <span>Sau khi kết nối, bất kỳ lượt tích điểm danh hoặc thêm/sửa đoàn viên nào trên app cũng sẽ tự động đồng bộ hóa thời gian thực lên Sheets!</span>
                      </div>
                    </li>
                  </ol>
                  
                  <div className="bg-emerald-900/15 border border-emerald-500/10 p-3 rounded-xl text-[11px] text-emerald-400/90 leading-relaxed text-left">
                    💡 <strong>Mẹo hay:</strong> Google Sheets của bạn sẽ tự động phân bổ cột headers, tô màu lá xanh / dương sáng tiêu chuẩn văn phòng cực kỳ trực quan và hoàn chỉnh!
                  </div>
                </div>

              </div>
            </motion.div>
          )}

      {/* --- GOOGLE APPS SCRIPT CODE DIALOG --- */}
      <AnimatePresence>
        {showScriptModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-center items-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="bg-white w-full max-w-2xl rounded-3xl border border-slate-200 shadow-2xl overflow-hidden p-6 relative flex flex-col gap-4 text-left"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5 justify-start">
                  <div className="bg-blue-50 text-blue-600 p-2.5 rounded-xl border border-blue-100">
                    <FileCode className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-800 text-sm md:text-base">Mã nguồn Google Apps Script</h3>
                    <p className="text-slate-500 text-[11px] mt-0.5">Dùng để triển khai Webhook API 2 chiều đọc ghi trực tiếp lên trang tính</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowScriptModal(false)}
                  className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-xl transition-all cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="bg-slate-950 rounded-xl p-4 overflow-hidden border border-slate-800 flex flex-col relative">
                  <div className="flex justify-between items-center mb-2.5">
                    <span className="text-[10px] uppercase font-bold text-emerald-400 font-mono tracking-widest bg-emerald-900/20 px-2 py-0.5 rounded border border-emerald-500/10">google_proxy.js</span>
                    <button
                      type="button"
                      onClick={() => {
                        window.navigator.clipboard.writeText(generateAppsScriptCode());
                        triggerToast("📋 Đã sao chép mã Apps Script vào bộ nhớ đệm!");
                      }}
                      className="text-white hover:text-emerald-400 text-11px font-bold flex items-center gap-1.5 bg-white/5 hover:bg-white/10 px-3.5 py-1.5 rounded-xl transition-all cursor-pointer border border-white/5"
                    >
                      <Copy className="h-3.5 w-3.5" /> Sao chép toàn bộ code
                    </button>
                  </div>
                  
                  <textarea
                    readOnly
                    rows={12}
                    value={generateAppsScriptCode()}
                    className="w-full bg-transparent text-[11px] font-mono text-slate-300 focus:outline-none scrollbar-thin resize-none"
                  />
                </div>

                <div className="text-[11.5px] text-slate-500 leading-relaxed bg-slate-55 border border-slate-200/60 p-3.5 rounded-xl space-y-1 bg-slate-50">
                  <p><strong>💡 Hướng dẫn nhanh:</strong></p>
                  <p>1. Tại Google Sheet của bạn, vào <strong>Tiện ích mở rộng (Extensions)</strong> &gt; <strong>Apps Script</strong>.</p>
                  <p>2. Xóa hết code mặc định, dán toàn bộ đoạn code đã copy ở trên vào.</p>
                  <p>3. Lưu lại và nhấn nút <strong>Triển khai (Deploy)</strong> &gt; <strong>Triển khai mới (New deployment)</strong>.</p>
                  <p>4. Chọn loại là <strong>Cấu hình Web (Web App)</strong>, đặt phân quyền truy cập là <strong>Bất kỳ ai (Anyone)</strong> rồi triển khai.</p>
                  <p>5. Copy liên kết Web App thu được dán vào ô nhập liệu Webhook tương ứng.</p>
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-slate-150">
                <button
                  type="button"
                  onClick={() => setShowScriptModal(false)}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
                >
                  Xong, đóng hộp thoại
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- MANDATORY ABSENCE NOTE PROMPT MODAL --- */}
      <AnimatePresence>
        {absencePrompt !== null && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-center items-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="bg-white w-full max-w-md rounded-3xl border border-slate-200 shadow-2xl overflow-hidden p-6 relative flex flex-col gap-4"
            >
              {/* Modal header */}
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <div className={`p-2.5 rounded-xl border ${
                  absencePrompt.status === "absent_excused" 
                    ? "bg-amber-50 text-amber-600 border-amber-100" 
                    : "bg-rose-50 text-rose-600 border-rose-100"
                }`}>
                  <UserX className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-800 text-sm md:text-base">
                    Lý Do Vắng Mặt (Bắt Buộc)
                  </h3>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Được yêu cầu bắt buộc đối với trường hợp ghi nhận vắng mặt.
                  </p>
                </div>
              </div>

              {/* Message */}
              <div className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200/60">
                Bạn đang ghi nhận đồng chí <strong className="text-slate-900 font-extrabold">{absencePrompt.memberName}</strong> ở trạng thái{" "}
                <span className={`px-2 py-0.5 rounded font-extrabold text-[10px] uppercase tracking-wide border ${
                  absencePrompt.status === "absent_excused" 
                    ? "bg-amber-100 text-amber-800 border-amber-200" 
                    : "bg-rose-100 text-rose-800 border-rose-200"
                }`}>
                  {absencePrompt.status === "absent_excused" ? "Vắng CÓ PHÉP" : "Vắng KHÔNG PHÉP"}
                </span>
                .
              </div>

              {/* Quick Choice Reason Preset Toggles */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Gợi ý lý do nhanh:</span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "Bận thi cử / Lịch học trùng",
                    "Ốm đau / Lý do sức khỏe cá nhân",
                    "Gia đình có việc hiếu hỉ đột xuất",
                    "Bận lịch trực công tác cơ quan",
                    "Hủy liên lạc / Không phản hồi"
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setAbsenceNoteText(preset);
                        setAbsenceNoteError("");
                      }}
                      className="text-[10.5px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 hover:text-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 transition-all cursor-pointer"
                    >
                      💡 {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reason input form */}
              <form onSubmit={confirmAbsenceWithNote} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Nhập chi tiết ghi chú / phản hồi:
                  </label>
                  <textarea
                    rows={3}
                    value={absenceNoteText}
                    onChange={(e) => {
                      setAbsenceNoteText(e.target.value);
                      if (e.target.value.trim()) setAbsenceNoteError("");
                    }}
                    placeholder="Ví dụ: Đã nhắn xin phép nghỉ sinh hoạt do bận đi trực ca chiều đột xuất..."
                    className={`w-full bg-slate-50 border rounded-2xl px-3.5 py-2.5 text-xs text-slate-850 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all resize-none ${
                      absenceNoteError ? "border-rose-500 ring-2 ring-rose-100" : "border-slate-200"
                    }`}
                  />
                  {absenceNoteError && (
                    <p className="text-rose-600 text-[10px] font-extrabold flex items-center gap-1">
                      ⚠️ {absenceNoteError}
                    </p>
                  )}
                </div>

                {/* Confirm buttons */}
                <div className="flex gap-2 justify-end pt-2 border-t border-slate-150">
                  <button
                    type="button"
                    onClick={() => {
                      setAbsencePrompt(null);
                      setAbsenceNoteText("");
                      setAbsenceNoteError("");
                    }}
                    className="px-4 py-2 hover:bg-slate-100 text-slate-600 text-xs font-bold rounded-xl border border-slate-200 transition-all cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/10 transition-all cursor-pointer"
                  >
                    Xác nhận & Điểm danh
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- CONFIRM DELETE MEMBER MODAL --- */}
      <AnimatePresence>
        {memberToDelete !== null && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-center items-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="bg-white w-full max-w-sm rounded-3xl border border-slate-200 shadow-2xl overflow-hidden p-6 relative flex flex-col gap-4 text-center"
            >
              <div className="mx-auto bg-rose-50 text-rose-600 p-3 rounded-full border border-rose-100 w-12 h-12 flex items-center justify-center">
                <Trash2 className="h-6 w-6" />
              </div>
              
              <div className="space-y-1.5">
                <h3 className="font-extrabold text-slate-800 text-sm md:text-base">
                  Xác Nhận Xóa Đoàn Viên
                </h3>
                <p className="text-slate-500 text-xs">
                  Bạn có chắc chắn muốn xóa đoàn viên <strong className="text-slate-800 font-bold">{memberToDelete.name}</strong> không? Hành động này sẽ xóa vĩnh viễn hồ sơ của đồng chí này khỏi danh sách quản lý.
                </p>
              </div>

              <div className="flex gap-2 justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setMemberToDelete(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold rounded-xl transition-all cursor-pointer w-full"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={confirmDeleteMemberExecution}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-md shadow-rose-600/10 transition-all cursor-pointer w-full"
                >
                  Xác nhận Xóa
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- CONFIRM DELETE HISTORY MODAL --- */}
      <AnimatePresence>
        {showHistoryDeleteConfirm && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-center items-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="bg-white w-full max-w-sm rounded-3xl border border-slate-200 shadow-2xl overflow-hidden p-6 relative flex flex-col gap-4 text-center"
            >
              <div className="mx-auto bg-rose-50 text-rose-600 p-3 rounded-full border border-rose-100 w-12 h-12 flex items-center justify-center">
                <History className="h-6 w-6" />
              </div>
              
              <div className="space-y-1.5">
                <h3 className="font-extrabold text-slate-800 text-sm md:text-base">
                  Xóa Nhật Ký Điểm Danh
                </h3>
                <p className="text-slate-500 text-xs">
                  Bạn có chắc chắn muốn xóa toàn bộ lịch sử điểm danh thời gian thực không? Thao tác này không thể hoàn tác.
                </p>
              </div>

              <div className="flex gap-2 justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setShowHistoryDeleteConfirm(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold rounded-xl transition-all cursor-pointer w-full"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={clearHistory}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-md shadow-rose-600/10 transition-all cursor-pointer w-full"
                >
                  Xóa Nhật Ký
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
