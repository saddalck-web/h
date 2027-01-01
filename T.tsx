import React from 'react';
import { Text, TextProps } from 'react-native';
import { F } from '../lib/themes';

type Props = TextProps & {
  weight?: keyof typeof F;
  /** Arabic copy: right-aligned, right-to-left */
  rtl?: boolean;
};

export default function T({ weight = 'regular', rtl, style, ...rest }: Props) {
  return (
    <Text
      {...rest}
      style={[
        { fontFamily: F[weight] },
        rtl ? { textAlign: 'right', writingDirection: 'rtl' } : null,
        style,
      ]}
    />
  );
}
