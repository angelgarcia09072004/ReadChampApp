import React from 'react';
import { COLORS } from '../theme';

interface GameButtonProps {
  title: string;
  onPress: () => void;
  color?: string;
}

export const GameButton: React.FC<GameButtonProps> = ({
  title,
  onPress,
  color = COLORS.success,
}) => {
  return (
    <button
      type="button"
      onClick={onPress}
      className="rc-game-btn-wrap"
      aria-label={title}
    >
      <span
        className="rc-game-btn-shadow"
        style={{ backgroundColor: color, opacity: 0.5 }}
      />
      <span className="rc-game-btn-face" style={{ backgroundColor: color }}>
        {title}
      </span>
    </button>
  );
};

export default GameButton;
