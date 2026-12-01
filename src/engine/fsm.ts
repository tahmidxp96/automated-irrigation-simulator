import { FSMState } from '../types';

export interface FSMTransitionInput {
  currentState: FSMState;
  dat: number;
  maxDat: number;
  consolidatedLevelCm: number;
  triggerThresholdCm: number | null;
  targetDepthCm: number;
  validSensorsCount: number;
  isConservativeTrigger: boolean;
  minutesSinceLastPumping: number;
  antiCyclingMin: number;
  dryRunDetected: boolean;
  isPumpingActive: boolean;
  dwellRemainingMin: number;
}

export interface FSMTransitionOutput {
  nextState: FSMState;
  shouldStartPump: boolean;
  shouldStopPump: boolean;
  statusMessage: string;
  statusColor: string;
  contactorLed: 'green' | 'red' | 'amber' | 'off';
}

export function updateFSM(input: FSMTransitionInput): FSMTransitionOutput {
  const {
    currentState,
    dat,
    maxDat,
    consolidatedLevelCm,
    triggerThresholdCm,
    validSensorsCount,
    isConservativeTrigger,
    minutesSinceLastPumping,
    antiCyclingMin,
    dryRunDetected,
    isPumpingActive,
    dwellRemainingMin,
  } = input;

  // 1. Check for fault condition (dry-run or 0 valid sensors)
  if (dryRunDetected || validSensorsCount === 0) {
    return {
      nextState: 'STATE_FAULT',
      shouldStartPump: false,
      shouldStopPump: true,
      statusMessage: dryRunDetected
        ? 'FAULT: Well pump dry-run detected! Lockout activated.'
        : 'FAULT: Zero valid sensors! ESP-NOW link failure.',
      statusColor: 'text-red-400',
      contactorLed: 'red',
    };
  }

  // 2. Check for terminal ripening / inactive stage (triggerThresholdCm === null or maxDat reached)
  if (triggerThresholdCm === null || dat >= maxDat) {
    return {
      nextState: 'STATE_INACTIVE',
      shouldStartPump: false,
      shouldStopPump: true,
      statusMessage: 'Ripening / Terminal Draining Phase: AWD monitoring inactive.',
      statusColor: 'text-slate-400',
      contactorLed: 'off',
    };
  }

  switch (currentState) {
    case 'STATE_FAULT':
      // Requires user reset or recovery of valid sensors
      if (validSensorsCount >= 2 && !dryRunDetected) {
        return {
          nextState: 'STATE_IDLE',
          shouldStartPump: false,
          shouldStopPump: true,
          statusMessage: 'Sensors restored. Central station returned to IDLE.',
          statusColor: 'text-emerald-400',
          contactorLed: 'green',
        };
      }
      return {
        nextState: 'STATE_FAULT',
        shouldStartPump: false,
        shouldStopPump: true,
        statusMessage: 'FAULT LOCKOUT: Awaiting sensor or safety clearance.',
        statusColor: 'text-red-400',
        contactorLed: 'red',
      };

    case 'STATE_IDLE':
      // Check if irrigation is triggered
      if (isConservativeTrigger || (triggerThresholdCm !== null && consolidatedLevelCm <= triggerThresholdCm)) {
        // Check anti-cycling timer
        if (minutesSinceLastPumping < antiCyclingMin) {
          const remainingMin = Math.round(antiCyclingMin - minutesSinceLastPumping);
          return {
            nextState: 'STATE_IDLE',
            shouldStartPump: false,
            shouldStopPump: true,
            statusMessage: `Trigger reached, but Anti-Cycling lockout active (${remainingMin} min remaining).`,
            statusColor: 'text-amber-400',
            contactorLed: 'amber',
          };
        }
        return {
          nextState: 'STATE_PRE_CHECKS',
          shouldStartPump: false,
          shouldStopPump: false,
          statusMessage: 'Water below trigger. Executing pre-checks (valves, head, voltage)...',
          statusColor: 'text-blue-400',
          contactorLed: 'amber',
        };
      }
      return {
        nextState: 'STATE_IDLE',
        shouldStartPump: false,
        shouldStopPump: true,
        statusMessage: `IDLE: Listening to 4 sub-stations. Water level: ${consolidatedLevelCm.toFixed(1)} cm`,
        statusColor: 'text-emerald-400',
        contactorLed: 'green',
      };

    case 'STATE_PRE_CHECKS':
      // Pre-checks verified -> transition to ACTUATION
      return {
        nextState: 'STATE_ACTUATION',
        shouldStartPump: true,
        shouldStopPump: false,
        statusMessage: 'Pre-checks OK: Pump energized! Reflooding to target depth.',
        statusColor: 'text-sky-400',
        contactorLed: 'green',
      };

    case 'STATE_ACTUATION':
      // Pump is running
      if (!isPumpingActive) {
        // Target reached, transition to SETTLEMENT
        return {
          nextState: 'STATE_SETTLEMENT',
          shouldStartPump: false,
          shouldStopPump: true,
          statusMessage: 'Target depth reached. Pump de-energized. 30-min settlement dwell...',
          statusColor: 'text-indigo-400',
          contactorLed: 'green',
        };
      }
      return {
        nextState: 'STATE_ACTUATION',
        shouldStartPump: false,
        shouldStopPump: false,
        statusMessage: 'PUMP ACTIVE: Delivering water to rice plot...',
        statusColor: 'text-sky-400',
        contactorLed: 'green',
      };

    case 'STATE_SETTLEMENT':
      if (dwellRemainingMin <= 0) {
        return {
          nextState: 'STATE_IDLE',
          shouldStartPump: false,
          shouldStopPump: true,
          statusMessage: 'Settlement complete. Stilling wells stabilized. Central station IDLE.',
          statusColor: 'text-emerald-400',
          contactorLed: 'green',
        };
      }
      return {
        nextState: 'STATE_SETTLEMENT',
        shouldStartPump: false,
        shouldStopPump: true,
        statusMessage: `Settlement dwell active (${dwellRemainingMin}m remaining)...`,
        statusColor: 'text-indigo-400',
        contactorLed: 'green',
      };

    case 'STATE_INACTIVE':
    default:
      return {
        nextState: 'STATE_INACTIVE',
        shouldStartPump: false,
        shouldStopPump: true,
        statusMessage: 'System Inactive',
        statusColor: 'text-slate-400',
        contactorLed: 'off',
      };
  }
}
