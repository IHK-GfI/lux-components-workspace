export declare type LuxThemePalette = 'primary' | 'accent' | 'warn' | undefined;
export declare type LuxFgColor = 'white' | 'black';
export declare type LuxBgBaseColor = 'red' | 'green' | 'purple' | 'blue' | 'gray' | 'orange' | 'yellow' | 'pink' | 'lightblue';
export declare type LuxBgAllColor = LuxBgBaseColor | 'black' | 'white';
export declare type LuxBadgeColor = LuxBgBaseColor | 'black';
export declare type LuxBadgeSize = 'small' | 'medium' | 'large' | '';
export declare type LuxIconColor = LuxBgBaseColor | 'black';
export declare type LuxMessageBoxColor = LuxBgBaseColor | 'white';
export declare type LuxProgressColor = LuxBgBaseColor;
export declare type LuxSnackbarColor = LuxBgBaseColor | 'white';
export declare type LuxTextboxColor = 'red' | 'blue' | 'green' | 'yellow';
export declare type LuxAccordionColor = 'primary' | 'accent' | 'warn' | 'neutral';
export declare type LuxChipColor = 'primary' | 'accent' | 'warn' | 'neutral';

export const LuxBgAllColors: LuxBgAllColor[] = [
  'red',
  'green',
  'purple',
  'blue',
  'gray',
  'orange',
  'black',
  'white',
  'yellow',
  'pink',
  'lightblue'
];
export const LuxBadgeColors: LuxBadgeColor[] = ['blue', 'green', 'red', 'orange', 'yellow', 'lightblue', 'pink', 'gray', 'black', 'purple'];
export const LuxIconColors: LuxIconColor[] = ['red', 'green', 'purple', 'blue', 'gray', 'orange', 'black', 'yellow', 'pink', 'lightblue'];
export const LuxMessageBoxColors: LuxMessageBoxColor[] = ['white', 'blue', 'red', 'green', 'gray', 'orange', 'yellow', 'purple'];
export const LuxProgressColors: LuxProgressColor[] = ['red', 'green', 'purple', 'blue', 'gray', 'orange'];
export const LuxSnackbarColors: LuxSnackbarColor[] = ['white', 'red', 'blue', 'green', 'orange', 'yellow'];
export const LuxTextboxColors: LuxTextboxColor[] = ['red', 'blue', 'green', 'yellow'];
export const LuxAccordionColors: LuxAccordionColor[] = ['primary', 'accent', 'warn', 'neutral'];
export const LuxChipColors: LuxChipColor[] = ['primary', 'accent', 'warn', 'neutral'];
