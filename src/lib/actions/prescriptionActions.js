'use server';

import { runAction } from './runAction';
import {
  createPrescription, updatePrescription, deletePrescription,
} from '@/lib/services/prescriptionService';

// Prescriptions are for the admin and consultants only. Errors are returned, not thrown.
const PRESCRIBERS = ['admin', 'consultant'];
const run = (fn, paths = ['/consultations']) => runAction(PRESCRIBERS, fn, { paths });

export async function createPrescriptionAction(consultationId, data) {
  return run(() => createPrescription(consultationId, data));
}

export async function updatePrescriptionAction(id, data) {
  return run(() => updatePrescription(id, data));
}

export async function deletePrescriptionAction(id) {
  return run(() => deletePrescription(id));
}
