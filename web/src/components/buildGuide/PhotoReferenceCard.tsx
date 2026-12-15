import React from 'react';
import { ZoomIn } from 'lucide-react';
import { LightboxPhoto } from './types';

interface InlinePhotoNotesProps {
  heading?: string;
  notes: string[];
  className?: string;
}

/**
 * Renders hardware photo notes inline inside build guide cards.
 */
export const InlinePhotoNotes: React.FC<InlinePhotoNotesProps> = ({
  heading,
  notes,
  className = '',
}) => {
  if (!notes || notes.length === 0) return null;

  return (
    <div className={`build-inline-photo-notes ${className}`.trim()}>
      {heading && <h6 className="build-inline-notes-heading">{heading}</h6>}
      <ul className="build-inline-notes-list">
        {notes.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>
    </div>
  );
};

interface PhotoReferenceCardProps {
  src: string;
  title: string;
  caption: string;
  zoomLabel: string;
  notesHeading?: string;
  notes: string[];
  className?: string;
  photoBoxClassName?: string;
  onSelectPhoto: (photo: LightboxPhoto) => void;
}

/**
 * Shared reference photo card displaying an image (opening full-screen on click) with notes inline on the page.
 */
export const PhotoReferenceCard: React.FC<PhotoReferenceCardProps> = ({
  src,
  title,
  caption,
  zoomLabel,
  notesHeading,
  notes,
  className = '',
  photoBoxClassName = 'diode-real-photo-box',
  onSelectPhoto,
}) => {
  return (
    <div className={`build-master-reference-card ${className}`.trim()}>
      <div className="diode-real-photo-header">
        <div>
          <h5>{title}</h5>
          <p>{caption}</p>
        </div>
      </div>

      <div
        className={`build-master-photo-box ${photoBoxClassName}`.trim()}
        onClick={() => onSelectPhoto({ src, title })}
        title={zoomLabel}
      >
        <img src={src} alt={title} className="build-master-image" />
        <div className="build-master-zoom-overlay">
          <ZoomIn size={16} />
          <span>{zoomLabel}</span>
        </div>
      </div>

      <InlinePhotoNotes heading={notesHeading} notes={notes} />
    </div>
  );
};
