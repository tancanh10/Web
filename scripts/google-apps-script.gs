function doGet(e) {
  return jsonResponse({ ok: true, service: 'Naphutech Google Sheets bridge' });
}

function doPost(e) {
  var payload;
  try {
    payload = JSON.parse(e.postData && e.postData.contents ? e.postData.contents : '{}');
  } catch (error) {
    return jsonResponse({ ok: false, error: 'Payload JSON không hợp lệ.' });
  }

  try {
    if (!payload.action || !payload.spreadsheetId) {
      throw new Error('Thiếu action hoặc spreadsheetId.');
    }

    var spreadsheet = SpreadsheetApp.openById(String(payload.spreadsheetId));
    var sheetName = String(payload.sheetName || '').trim();
    if (!sheetName) throw new Error('Thiếu tên trang tính.');

    var sheet = spreadsheet.getSheetByName(sheetName);
    if (payload.action === 'read') {
      if (!sheet) throw new Error('Không tìm thấy trang tính: ' + sheetName);
      var readRange = String(payload.range || 'A:Z');
      var values = sheet.getRange(readRange).getValues();
      return jsonResponse({ ok: true, values: values });
    }

    if (payload.action === 'write') {
      if (!Array.isArray(payload.values)) throw new Error('Dữ liệu ghi phải là danh sách các dòng.');
      if (!sheet) sheet = spreadsheet.insertSheet(sheetName);

      var values = payload.values;
      var rowCount = values.length;
      var columnCount = values.reduce(function (maximum, row) {
        return Math.max(maximum, Array.isArray(row) ? row.length : 0);
      }, 1);
      var startRow = 1;
      var startColumn = 1;
      var range = sheet.getRange(startRow, startColumn, rowCount, columnCount);
      range.setValues(values);

      if (sheet.getMaxRows() > rowCount) {
        sheet.getRange(rowCount + 1, 1, sheet.getMaxRows() - rowCount, sheet.getMaxColumns()).clearContent();
      }
      SpreadsheetApp.flush();
      return jsonResponse({ ok: true, rowsWritten: rowCount });
    }

    throw new Error('Action không được hỗ trợ.');
  } catch (error) {
    return jsonResponse({ ok: false, error: error && error.message ? error.message : String(error) });
  }
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
