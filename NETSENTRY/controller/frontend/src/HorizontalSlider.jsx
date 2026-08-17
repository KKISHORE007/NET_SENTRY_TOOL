import React, { useRef } from 'react';
import './hud.css';

const HorizontalSlider = ({ options }) => {
  const containerRef = useRef(null);

  const scrollLeft = () => {
    if (containerRef.current) containerRef.current.scrollBy({ left: -250, behavior: 'smooth' });
  };
  
  const scrollRight = () => {
    if (containerRef.current) containerRef.current.scrollBy({ left: 250, behavior: 'smooth' });
  };

  return (
    <div className="slider-wrapper">
      <div className="slider-container" ref={containerRef}>
        {options.map((option, i) => (
          <div key={i} className={`slider-item ${option.isActive ? 'active-toggle' : ''}`} onClick={option.onClick}>
            <div className="slider-icon-box">
              {option.icon}
            </div>
            <div className="slider-label">{option.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HorizontalSlider;
