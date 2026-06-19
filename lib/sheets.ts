"use client";

import type { UnionMember, AttendanceStore } from "../app/page";

export interface GoogleSheetsConfig {
  spreadsheetUrl: string;
  spreadsheetId: string;
  appsScriptUrl: string;
  isConnected: boolean;
  lastSyncedAt: string;
}

export const DEFAULT_SHEETS_CONFIG: GoogleSheetsConfig = {
  spreadsheetUrl: "",
  spreadsheetId: "",
  appsScriptUrl: "",
  isConnected: false,
  lastSyncedAt: "",
};

// Help extract spreadsheet ID from standard Google Sheets URL
export function extractSpreadsheetId(url: string): string {
  if (!url) return "";
  const cleaned = url.trim();
  // Match standard spreadsheet url formats
  const match = cleaned.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) {
    return match[1];
  }
  // Fallback if ID is input directly
  if (cleaned.length >= 25 && !cleaned.includes("/")) {
    return cleaned;
  }
  return "";
}

// Map Vietnamese status column values to type keys
function parseStatusToKey(statusStr: string): "present" | "absent_excused" | "absent_unexcused" {
  const norm = (statusStr || "").toLowerCase().trim();
  if (norm.includes("vắng phép") || norm.includes("cơ phép") || norm.includes("có phép") || norm === "absent_excused") {
    return "absent_excused";
  }
  if (norm.includes("không phép") || norm.includes("không") || norm.includes("vắng kp") || norm === "absent_unexcused") {
    return "absent_unexcused";
  }
  return "present";
}

// Clean and Parse Google Sheets Vizualization JSON response
export function parseGoogleVizJson(responseText: string): any[] {
  try {
    const match = responseText.match(/google\.visualization\.Query\.setResponse\(([\s\S]*?)\);/);
    if (!match) return [];
    
    const obj = JSON.parse(match[1]);
    if (!obj.table || !obj.table.rows) return [];
    
    return obj.table.rows.map((row: any) => {
      return row.c ? row.c.map((cell: any) => cell ? (cell.v !== null ? cell.v : "") : "") : [];
    });
  } catch (error) {
    console.error("Error parsing visualizer JSON:", error);
    return [];
  }
}

// Download local members list as template CSV
export function downloadTemplateCsv() {
  const headers = ["Mã đoàn viên", "Họ và tên", "Năm sinh", "Giới tính", "Chức vụ", "Đơn vị", "Ghi chú hồ sơ", "Số điện thoại", "Email", "Ngày vào Đoàn", "Trạng thái"];
  const rows = [
    ["m1", "Đỗ Văn Đạt", "1998", "Nam", "Bí thư", "Chi Đoàn thôn Đâu Kiên", "", "0912345678", "dat198hp@gmail.com", "2014-03-26", "Hoạt động"],
  ];
  
  const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(r => r.map(v => `"${v}"`).join(","))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", "union_sheets_template.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Generate the fully pre-configured GAS deployment code
export function generateAppsScriptCode(): string {
  return `/**
 * BAN CHẤP HÀNH ĐOÀN THANH NIÊN
 * Google Sheets Database Proxy Script
 * 
 * Hướng dẫn triển khai:
 * 1. Trên Google Sheets, nhấn 'Tiện ích mở rộng' -> 'Apps Script'.
 * 2. Xóa sạch code cũ, dán toàn bộ code này vào.
 * 3. Nhấn nút 'Lưu' (biểu tượng đĩa mềm - Ctrl+S).
 * 4. Nhấn 'Triển khai' -> 'Triển khai mới' (Deploy -> New deployment).
 * 5. Chọn Loại cấu hình: 'Ứng dụng Web' (Web App).
 * 6. Để cấu hình:
 *    - Mô tả: 'Union Attendance Database API v1'
 *    - Thực thi dưới dạng tôi (Execute as: Me / email của bạn).
 *    - Ai có quyền truy cập: 'Bất kỳ ai' (Who has access: Anyone).
 * 7. Nhấn 'Triển khai' (Deploy). Cấp quyền truy cập tài khoản khi được nhắc.
 * 8. COPY đường link URL 'Ứng dụng đã triển khai' (Web App URL) dán vào ô 'Link Apps Script Webhook' trong ứng dụng của bạn.
 */

function doGet(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var result = { members: [], attendance: {} };
  
  try {
    // 1. Read members list
    var memberSheet = ss.getSheetByName("Danh sách Đoàn viên");
    if (memberSheet) {
      var memberData = memberSheet.getDataRange().getValues();
      if (memberData.length > 1) {
        for (var i = 1; i < memberData.length; i++) {
          var row = memberData[i];
          if (!row[0] || !row[1]) continue; // Skip empty row keys
          result.members.push({
            id: String(row[0]).trim(),
            name: String(row[1]).trim(),
            dob: Number(row[2]) || 2000,
            gender: String(row[3]).trim() === "Nữ" ? "Nữ" : "Nam",
            position: String(row[4]).trim() || "Đoàn viên",
            org: row.length > 5 ? String(row[5]).trim() : "",
            note: row.length > 6 ? String(row[6]).trim() : "",
            phone: row.length > 7 ? String(row[7]).trim() : "",
            email: row.length > 8 ? String(row[8]).trim() : "",
            joinDate: row.length > 9 && row[9] ? Utilities.formatDate(new Date(row[9]), Session.getScriptTimeZone(), "yyyy-MM-dd") : "2018-03-26",
            active: row.length > 10 ? String(row[10]).trim() !== "Tạm khóa" : true
          });
        }
      }
    }

    var attendanceSheet = ss.getSheetByName("Điểm danh");
    if (attendanceSheet) {
      var attendanceData = attendanceSheet.getDataRange().getValues();
      for (var j = 1; j < attendanceData.length; j++) {
        var attRow = attendanceData[j];
        var mId = attRow[0] ? String(attRow[0]).trim() : "";
        if (!mId) continue;

        var sDate = "";
        if (attRow[2]) {
          sDate = typeof attRow[2] === "string" ? String(attRow[2]).trim() : Utilities.formatDate(new Date(attRow[2]), Session.getScriptTimeZone(), "yyyy-MM-dd");
        }
        if (!sDate) continue;

        var statusValue = attRow[3] ? String(attRow[3]).trim() : "";
        var noteValue = attRow[4] ? String(attRow[4]).trim() : "";

        if (!result.attendance[sDate]) {
          result.attendance[sDate] = {};
        }
        result.attendance[sDate][mId] = {
          status: statusValue === "absent_unexcused" || statusValue.indexOf("không phép") > -1 ? "absent_unexcused" : (statusValue === "absent_excused" || statusValue.indexOf("có phép") > -1 ? "absent_excused" : "present"),
          note: noteValue || ""
        };
      }
    }

    return ContentService.createTextOutput(JSON.stringify({ success: true, data: result }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  try {
    var rawData = e.postData.contents;
    var data = JSON.parse(rawData);
    
    // 1. Sync Members
    if (data.members && data.members.length > 0) {
      var memberSheet = ss.getSheetByName("Danh sách Đoàn viên") || ss.insertSheet("Danh sách Đoàn viên");
      memberSheet.clear();
      memberSheet.appendRow(["Mã đoàn viên", "Họ và tên", "Năm sinh", "Giới tính", "Chức vụ", "Đơn vị", "Ghi chú hồ sơ", "Số điện thoại", "Email", "Ngày vào Đoàn", "Trạng thái hoạt động"]);
      
      // Formatting header
      memberSheet.getRange(1, 1, 1, 11).setFontWeight("bold").setBackground("#34A853").setFontColor("white");
      
      data.members.forEach(function(m) {
        memberSheet.appendRow([
          m.id,
          m.name,
          m.dob,
          m.gender,
          m.position,
          m.org || "",
          m.note || "",
          "'" + m.phone,  // Avoid stripping leading zeros
          m.email,
          m.joinDate,
          m.active ? "Hoạt động" : "Tạm khóa"
        ]);
      });
      memberSheet.autoResizeColumns(1, 11);
    }
    
    // 2. Sync Attendance
    if (data.attendance) {
      var attSheet = ss.getSheetByName("Điểm danh") || ss.insertSheet("Điểm danh");
      attSheet.clear();
      attSheet.appendRow(["Mã đoàn viên", "Tên đoàn viên", "Ngày sinh hoạt", "Trạng thái", "Ghi chú vắng"]);
      
      // Formatting header
      attSheet.getRange(1, 1, 1, 5).setFontWeight("bold").setBackground("#4285F4").setFontColor("white");
      
      // Setup members quick lookup
      var memoNames = {};
      if (data.members) {
        data.members.forEach(function(em) {
          memoNames[em.id] = em.name;
        });
      }
      
      for (var dKey in data.attendance) {
        var records = data.attendance[dKey];
        for (var memberUUID in records) {
          var item = records[memberUUID];
          var nameText = memoNames[memberUUID] || "Đoàn viên";
          var renderStatus = item.status === "present" ? "Có mặt" : (item.status === "absent_excused" ? "Vắng có phép" : "Vắng không phép");
          
          attSheet.appendRow([
            memberUUID,
            nameText,
            dKey,
            renderStatus,
            item.note || ""
          ]);
        }
      }
      attSheet.autoResizeColumns(1, 5);
    }
    
    return ContentService.createTextOutput(JSON.stringify({ success: true, message: "Đồng bộ hóa thành công lên Google Sheets!" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
`;
}
