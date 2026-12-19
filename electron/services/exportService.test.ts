import { describe, expect, it } from 'vitest';
import { sanitizeSpreadsheetCell } from './exportService';

describe('exportService', () => {
  it('prefixes formula-triggering characters to prevent spreadsheet formula injection', () => {
    expect(sanitizeSpreadsheetCell('=CMD("calc")')).toBe("'=CMD(\"calc\")");
    expect(sanitizeSpreadsheetCell('+SUM(A1:A2)')).toBe("'+SUM(A1:A2)");
    expect(sanitizeSpreadsheetCell('-1+1')).toBe("'-1+1");
    expect(sanitizeSpreadsheetCell('@HYPERLINK("http://evil")')).toBe(
      '\'@HYPERLINK("http://evil")'
    );
  });

  it('leaves normal metadata text untouched', () => {
    expect(sanitizeSpreadsheetCell('Peta Rupabumi Indonesia 1:25.000')).toBe(
      'Peta Rupabumi Indonesia 1:25.000'
    );
    expect(sanitizeSpreadsheetCell('')).toBe('');
  });
});
