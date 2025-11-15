import React from 'react';
import { Input } from '@/components/ui/input';
import { aplicarMascaraValor, parseValorBR } from '@/functions/formatters';

export default function InputValor({ value, onChange, placeholder = 'R$ 0,00', ...props }) {
  const [displayValue, setDisplayValue] = React.useState('');

  React.useEffect(() => {
    if (value) {
      const numero = typeof value === 'string' ? parseFloat(value) : value;
      setDisplayValue(aplicarMascaraValor((numero * 100).toString()));
    } else {
      setDisplayValue('');
    }
  }, [value]);

  const handleChange = (e) => {
    const mascarado = aplicarMascaraValor(e.target.value);
    setDisplayValue(mascarado);
    
    const numeroLimpo = parseValorBR(mascarado);
    if (onChange) {
      onChange(numeroLimpo);
    }
  };

  return (
    <Input
      {...props}
      value={displayValue}
      onChange={handleChange}
      placeholder={placeholder}
      className={`text-right ${props.className || ''}`}
    />
  );
}