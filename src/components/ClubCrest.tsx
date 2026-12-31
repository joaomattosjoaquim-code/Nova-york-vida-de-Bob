import React, { useId } from 'react';
import { Club } from '../types/game';

interface ClubCrestProps {
  club: Club;
  size?: number;
  className?: string;
}

export const ClubCrest: React.FC<ClubCrestProps> = ({ club, size = 36, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const clipId = `shield_${club.id}_${uid}`;

  // Contrast check for text inside shield
  const isLightPrimary =
    club.primary.toUpperCase() === '#FFFFFF' ||
    club.primary.toUpperCase() === '#F8FAFC' ||
    club.primary.toUpperCase() === '#F1F5F9' ||
    club.primary.toUpperCase() === '#FACC15';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-label={`Escudo ${club.name}`}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M10 10C10 8.5 11.2 7 13 7H51C52.8 7 54 8.5 54 10V30C54 44.5 41.5 54.2 32 58C22.5 54.2 10 44.5 10 30V10Z" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="8" y="6" width="48" height="54" fill={club.primary} />
        {club.pattern === 'stripes' && (
          <>
            <rect x="17" y="6" width="8" height="54" fill={club.secondary} />
            <rect x="33" y="6" width="8" height="54" fill={club.secondary} />
            <rect x="49" y="6" width="8" height="54" fill={club.secondary} />
          </>
        )}
        {club.pattern === 'hoops' && (
          <>
            <rect x="8" y="16" width="48" height="9" fill={club.secondary} />
            <rect x="8" y="34" width="48" height="9" fill={club.secondary} />
          </>
        )}
        {club.pattern === 'sash' && (
          <polygon points="8,48 48,6 58,6 58,16 18,58 8,58" fill={club.secondary} />
        )}
        {club.pattern === 'solid' && (
          <rect x="8" y="6" width="48" height="11" fill={club.secondary} fillOpacity="0.92" />
        )}
        {/* Subtle top sheen */}
        <path d="M10 7H54V26C40 21 24 21 10 26V7Z" fill="white" fillOpacity="0.08" />
        {/* Center dark band for code legibility */}
        <rect x="10" y="23" width="44" height="16" fill="#080C12" fillOpacity="0.72" />
      </g>

      <path
        d="M10 10C10 8.5 11.2 7 13 7H51C52.8 7 54 8.5 54 10V30C54 44.5 41.5 54.2 32 58C22.5 54.2 10 44.5 10 30V10Z"
        stroke={isLightPrimary ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.35)'}
        strokeWidth="2.2"
      />
      <text
        x="32"
        y="34.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="Barlow Condensed, sans-serif"
        fontWeight="800"
        fontSize="12"
        letterSpacing="0.8"
      >
        {club.code}
      </text>
    </svg>
  );
};

export const SoccerTrophySvg: React.FC<{ size?: number; className?: string }> = ({
  size = 56,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="goldCup" x1="16" y1="8" x2="48" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFE57F" />
        <stop offset="45%" stopColor="#F5B700" />
        <stop offset="100%" stopColor="#A67100" />
      </linearGradient>
    </defs>
    {/* Handles */}
    <path
      d="M18 14H12C9.5 14 8 16.5 8 19.5C8 24.5 12 28 18 28"
      stroke="url(#goldCup)"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M46 14H52C54.5 14 56 16.5 56 19.5C56 24.5 52 28 46 28"
      stroke="url(#goldCup)"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    {/* Cup body */}
    <path
      d="M18 10H46V23C46 31.5 39.8 38 32 38C24.2 38 18 31.5 18 23V10Z"
      fill="url(#goldCup)"
    />
    {/* Soccer ball emblem */}
    <circle cx="32" cy="22" r="5.5" fill="#181204" fillOpacity="0.35" />
    <circle cx="32" cy="22" r="4.2" stroke="#FFF4C2" strokeWidth="1.2" />
    {/* Stem & Base */}
    <rect x="29" y="38" width="6" height="9" fill="url(#goldCup)" />
    <path d="M22 47H42L45 53H19L22 47Z" fill="url(#goldCup)" />
    <rect x="17" y="53" width="30" height="4.5" rx="1.5" fill="#2A2008" stroke="#F5B700" strokeWidth="1.2" />
  </svg>
);
