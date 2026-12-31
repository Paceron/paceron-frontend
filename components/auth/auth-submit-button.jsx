import { Button } from '../shared/button.jsx';

export function AuthSubmitButton({ className = '', idPrefix, label, loading = false, onPress }) {
  return (
    <Button
      accessibilityState={{ busy: loading, disabled: loading }}
      className={className}
      idPrefix={`${idPrefix}-submit-button`}
      label={label}
      level="primary"
      loading={loading}
      onPress={onPress}
      size="lg"
    />
  );
}
