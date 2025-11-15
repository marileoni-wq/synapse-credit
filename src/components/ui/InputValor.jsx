import React from 'react';
import { Input } from '@/components/ui/input';
import { aplicarMascaraValor, parseValorBR } from '@/components/utils/formatters';

export default function InputValor({ value, onChange, placeholder = 'R$ 0,00', ...props }) {
  const [displayValue, setDisplayValue] = React.useState('');

  React.useEffect(() => {
    if (value || value === 0) {
      const numero = typeof value === 'string' ? parseFloat(value) || 0 : value;
      const valorCentavos = Math.round(numero * 100).toString();
      setDisplayValue(aplicarMascaraValor(valorCentavos));
    } else {
      setDisplayValue('');
    }
  }, [value]);

  const handleChange = (e) => {
    const inputValue = e.target.value;
    const mascarado = aplicarMascaraValor(inputValue);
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