'use client';

import { motion } from 'framer-motion';
import { buttonClasses } from './buttonStyles';


export default function Button({
  variant = 'primary',
  size = 'md',
  children,
  className,
  disabled,
  ...rest
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.1 }}
      disabled={disabled}
      className={buttonClasses({ variant, size, className })}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
