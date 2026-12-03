import React, { useState } from 'react';
import { useSchool } from '../context/SchoolContext';
import { Calendar, Printer, BookOpen, Clock } from 'lucide-react';

export const TimetableManagement = () => {
  const { classList, timetable, schoolInfo } = useSchool();
  const [selectedClassId, setSelectedClassId] = useState(() => classList[0]?.id || 'CLS-G1A');

  const currentClass = classList.find((c) => c.id === selectedClassId) || classList[0];
  const schedule = timetable[selectedClassId] || timetable['CLS-G6A'] || [];

  return (
    <div className="page-content">
      {/* Control Bar */}
      <div className="control-bar no-print">
        <div className="control-bar-left">
          <select
            className="filter-select"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
          >
            {classList.map((c) => (
              <option key={c.id} value={c.id}>
                កាលវិភាគ {c.name} ({c.shift.split(' ')[0]}) - {c.homeroomTeacher}
              </option>
            ))}
          </select>
        </div>

        <div className="control-bar-right">
          <button className="btn-action-print" onClick={() => window.print()} title="បោះពុម្ពកាលវិភាគ">
            <Printer size={16} />
            <span>បោះពុម្ពកាលវិភាគ</span>
          </button>
        </div>
      </div>

      {/* Timetable Header Card */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '12px',
          padding: '16px 20px',
          border: '1px solid #e5dfd5',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div>
          <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#82101e' }}>
            កាលវិភាគបង្រៀនប្រចាំសប្តាហ៍៖ {currentClass?.name} ({currentClass?.room})
          </h3>
          <span style={{ fontSize: '12.5px', color: '#555' }}>
            គ្រូប្រចាំថ្នាក់៖ <strong>{currentClass?.homeroomTeacher}</strong> | {currentClass?.shift}
          </span>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: '12px', color: '#777' }}>ឆ្នាំសិក្សា</span>
          <div style={{ fontWeight: 700 }}>{schoolInfo.academicYear}</div>
        </div>
      </div>

      {/* Timetable Grid Table */}
      <div className="table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: '160px' }}>ថ្ងៃសិក្សា</th>
              <th>ម៉ោងទី ១ (07:00-07:50)</th>
              <th>ម៉ោងទី ២ (07:55-08:45)</th>
              <th>ម៉ោងទី ៣ (09:05-09:55)</th>
              <th>ម៉ោងទី ៤ (10:00-10:50)</th>
            </tr>
          </thead>
          <tbody>
            {schedule.map((row, idx) => (
              <tr key={idx}>
                <td style={{ fontWeight: 700, backgroundColor: '#fbf9f6', color: '#82101e' }}>
                  {row.day}
                </td>
                <td style={{ padding: '14px', backgroundColor: '#ffffff' }}>
                  <span style={{ fontWeight: 600 }}>{row.p1}</span>
                </td>
                <td style={{ padding: '14px', backgroundColor: '#ffffff' }}>
                  <span style={{ fontWeight: 600 }}>{row.p2}</span>
                </td>
                <td style={{ padding: '14px', backgroundColor: '#ffffff' }}>
                  <span style={{ fontWeight: 600 }}>{row.p3}</span>
                </td>
                <td style={{ padding: '14px', backgroundColor: '#ffffff' }}>
                  <span style={{ fontWeight: 600 }}>{row.p4}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ fontSize: '12px', color: '#777', padding: '6px' }}>
        * ចន្លោះម៉ោងទី ២ និងម៉ោងទី ៣ មានម៉ោងចេញលេងរយៈពេល ២០នាទី (08:45 ដល់ 09:05)
      </div>
    </div>
  );
};
