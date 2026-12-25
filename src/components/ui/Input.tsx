import React, { useId } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

const Input: React.FC<InputProps> = ({ label, id, ...props }) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className="ui-input-wrapper">
      {label && <label htmlFor={inputId} className="ui-label"><span>{label}</span></label>}
      <input id={inputId} className="ui-input" {...props} />
    </div>
  );
};

export default Input;
