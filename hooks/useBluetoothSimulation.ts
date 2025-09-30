
import { useCallback } from 'react';

export const useBluetoothSimulation = () => {
  const sendCommand = useCallback((command: string) => {
    console.log(`[TREADMILL COMMAND]: ${command}`);
  }, []);

  const startTreadmill = useCallback(() => {
    sendCommand('07 (Start)');
    sendCommand('Speed 1');
  }, [sendCommand]);
  
  const setSpeed = useCallback((speed: number) => {
    if (speed < 1 || speed > 10) {
      console.error(`Invalid speed: ${speed}. Must be between 1 and 10.`);
      return;
    }
    sendCommand(`Speed ${speed}`);
  }, [sendCommand]);

  const pauseTreadmill = useCallback(() => {
    sendCommand('Speed 1');
  }, [sendCommand]);

  return { sendCommand, startTreadmill, setSpeed, pauseTreadmill };
};
