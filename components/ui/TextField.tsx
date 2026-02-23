import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

import { useAppTheme } from '@/theme';

interface TextFieldProps extends TextInputProps {
  label: string;
  helperText?: string;
  errorText?: string;
}

export function TextField({ label, helperText, errorText, style, ...props }: TextFieldProps) {
  const theme = useAppTheme();
  const hasError = Boolean(errorText);

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: theme.colors.text }]}>{label}</Text>
      <TextInput
        {...props}
        placeholderTextColor={theme.colors.textMuted}
        style={[
          styles.input,
          {
            color: theme.colors.text,
            backgroundColor: theme.colors.surface,
            borderColor: hasError ? theme.colors.danger : theme.colors.border,
          },
          style,
        ]}
      />
      {errorText ? (
        <Text style={[styles.helper, { color: theme.colors.danger }]}>{errorText}</Text>
      ) : helperText ? (
        <Text style={[styles.helper, { color: theme.colors.textMuted }]}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 52,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  helper: {
    fontSize: 13,
    marginTop: 6,
  },
});
