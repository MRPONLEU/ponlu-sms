import React from 'react';
import { X, Edit2, Trash2 } from 'lucide-react';

/**
 * Decorative floral watermark matching the modern-class-card hero header.
 */
export const CardFloralWatermark = () => (
  <svg
    className="modern-class-floral"
    viewBox="0 0 120 120"
    fill="currentColor"
    aria-hidden="true"
  >
    <circle cx="96" cy="96" r="14" />
    <ellipse cx="96" cy="64" rx="7" ry="16" />
    <ellipse cx="96" cy="64" rx="7" ry="16" transform="rotate(-30 96 96)" />
    <ellipse cx="96" cy="64" rx="7" ry="16" transform="rotate(-60 96 96)" />
    <ellipse cx="96" cy="64" rx="7" ry="16" transform="rotate(-90 96 96)" />
    <ellipse cx="96" cy="40" rx="4" ry="8" transform="rotate(-15 96 96)" />
    <ellipse cx="96" cy="40" rx="4" ry="8" transform="rotate(-45 96 96)" />
    <ellipse cx="96" cy="40" rx="4" ry="8" transform="rotate(-75 96 96)" />
  </svg>
);

/**
 * Shared profile detail modal styled after the modern-class-card layout
 * with a vibrant gradient hero header, clean key-value rows, and tinted action footer.
 */
export const ModernProfileModal = ({
  isOpen,
  onClose,
  theme,
  headerIcon,
  headerLabel,
  photo,
  nameKh,
  subtitle,
  badges = [],
  rows = [],
  extraSection = null,
  onEdit,
  onDelete,
  editLabel = 'កែប្រែព័ត៌មាន',
  closeLabel = 'បិទផ្ទាំង'
}) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content modern-profile-modal"
        style={{ boxShadow: `0 22px 48px -12px ${theme.shadow}` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="modern-profile-hero"
          style={{
            background: `linear-gradient(135deg, ${theme.from} 0%, ${theme.to} 100%)`
          }}
        >
          <CardFloralWatermark />

          <div className="modern-profile-hero-bar">
            <span className="modern-profile-type-pill">
              {headerIcon}
              <span>{headerLabel}</span>
            </span>
            <button
              type="button"
              className="modern-class-play-btn"
              onClick={onClose}
              title={closeLabel}
              aria-label={closeLabel}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="modern-profile-identity-center">
          <div
            className="modern-profile-avatar-circle"
            style={{
              background: photo
                ? '#ffffff'
                : `linear-gradient(135deg, ${theme.from} 0%, ${theme.to} 100%)`,
              boxShadow: `0 10px 26px ${theme.shadow}`
            }}
          >
            {photo ? (
              <img src={photo} alt={nameKh} />
            ) : (
              <span>{nameKh ? nameKh.charAt(0) : '?'}</span>
            )}
          </div>

          <h3 className="modern-profile-name-dark">{nameKh}</h3>
          {subtitle && <div className="modern-profile-sub-dark">{subtitle}</div>}
          {badges.length > 0 && (
            <div className="modern-profile-badges">
              {badges.map((badge, idx) => (
                <span
                  key={idx}
                  className="modern-profile-badge"
                  style={{
                    background: theme.tint,
                    border: `1px solid ${theme.border}`,
                    color: theme.accent,
                    fontFamily: badge.mono ? 'monospace' : undefined
                  }}
                >
                  {badge.text}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="modern-profile-body">
          <div>
            {rows.map((row, idx) => (
              <div key={idx} className="modern-profile-row">
                <span className="class-info-label">{row.label}</span>
                <span
                  className="class-info-val"
                  style={{
                    color: row.accent ? theme.accent : (row.color || '#1e293b'),
                    fontFamily: row.mono ? 'monospace' : undefined
                  }}
                >
                  {row.render ? row.render() : row.value}
                </span>
              </div>
            ))}
          </div>

          {extraSection}
        </div>

        <div className="modern-profile-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                style={{
                  border: `1px solid ${theme.border}`,
                  background: theme.tint,
                  color: theme.accent,
                  padding: '7px 14px',
                  borderRadius: '10px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Edit2 size={14} /> {editLabel}
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                className="btn-icon-delete"
                onClick={onDelete}
                title="លុប"
                style={{ width: '34px', height: '34px', borderRadius: '10px' }}
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            style={{ borderRadius: '10px', padding: '7px 16px', fontSize: '12.5px', fontWeight: 700 }}
          >
            {closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
