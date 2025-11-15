import React from 'react';
import { Input } from '@/components/ui/input';
import { formatarCNPJ, limparCNPJ, validarCNPJ } from '@/components/utils/formatters';

export default function InputCNPJ({ value, onChange, ...props }) {
  const [displayValue, setDisplayValue] = React.useState('');
  const [isValid, setIsValid] = React.useState(true);

  React.useEffect(() => {
    if (value) {
      setDisplayValue(formatarCNPJ(value));
      setIsValid(validarCNPJ(value));
    } else {
      setDisplayValue('');
      setIsValid(true);
    }
  }, [value]);

  const handleChange = (e) => {
    const valorLimpo = limparCNPJ(e.target.value);
    if (valorLimpo.length <= 14) {
      const formatado = formatarCNPJ(valorLimpo);
      setDisplayValue(formatado);
      setIsValid(validarCNPJ(valorLimpo));
      
      if (onChange) {
        onChange(valorLimpo);
      }
    }
  };

  return (
    <Input
      {...props}
      value={displayValue}
      onChange={handleChange}
      placeholder="00.000.000/0000-00"
      className={`${props.className || ''} ${!isValid && displayValue ? 'border-amber-400' : ''}`}
    />
  );
}