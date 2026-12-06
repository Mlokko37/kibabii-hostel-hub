export const STUDENT_REGISTRATION_NUMBER_PATTERN = /^[A-Z]{1,5}\/[0-9]{4,5}\/(?:[0-9]{2}|[0-9]{4})$/;

export function isValidStudentRegistrationNumber(value: string) {
  return STUDENT_REGISTRATION_NUMBER_PATTERN.test(value);
}
