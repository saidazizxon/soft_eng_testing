import * as db from './transcriptManager';

describe('TranscriptManager Unit Tests', () => {
  beforeEach(() => {
    db.initialize();
  });

  // 1. addStudent() returns a numeric ID and stores the student
  it('addStudent() should return numeric ID and store the student', () => {
    const id = db.addStudent('Aziza');
    expect(typeof id).toBe('number');
    expect(id).toBeGreaterThan(0);

    const ids = db.getStudentIDs('Aziza');
    expect(ids).toContain(id);

    const transcript = db.getTranscript(id);
    expect(transcript).toBeDefined();
    expect(transcript?.grades).toEqual([]);
  });

  // 2. Different students get different IDs, even with same name
  it('should assign different IDs to students with the same name', () => {
    const id1 = db.addStudent('Aziza');
    const id2 = db.addStudent('Aziza');
    expect(id1).not.toBe(id2);

    const ids = db.getStudentIDs('Aziza');
    expect(ids).toEqual(expect.arrayContaining([id1, id2]));
  });

  // 3. getTranscript() returns undefined for missing ID
  it('should return undefined for missing transcript ID', () => {
    expect(db.getTranscript(9999)).toBeUndefined();
  });

  // 4. deleteStudent() removes only the requested student and throws for missing
  it('should delete only the requested student and throw when deleting again', () => {
    const id1 = db.addStudent('Ali');
    const id2 = db.addStudent('Vali');

    db.deleteStudent(id1);

    const idsVali = db.getStudentIDs('Vali');
    expect(idsVali).toContain(id2);

    const idsAli = db.getStudentIDs('Ali');
    expect(idsAli).not.toContain(id1);

    expect(() => db.deleteStudent(id1)).toThrow();
  });

  // 5. addGrade() happy path and duplicate course rejection
  it('should add grades and reject duplicate courses', () => {
    const id = db.addStudent('Dilshod');

    db.addGrade(id, 'CS360', 95);
    db.addGrade(id, 'CS411', 85);

    const transcript = db.getTranscript(id);
    expect(transcript?.grades.length).toBe(2);

    expect(() => db.addGrade(id, 'CS360', 90)).toThrow();
  });

  // 6. getGrade() returns correct numeric grade and errors for missing student/course
  it('should return correct grade and throw for missing student or course', () => {
    const id = db.addStudent('Shahnoza');
    db.addGrade(id, 'CS360', 75);

    expect(db.getGrade(id, 'CS360')).toBe(75);
    expect(() => db.getGrade(id, 'CS999')).toThrow(); // missing course
    expect(() => db.getGrade(9999, 'CS360')).toThrow(); // missing student
  });
});
