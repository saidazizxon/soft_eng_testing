import * as client from './client/client';
import Express from 'express';
import * as http from 'http';
import transcriptServer from './server/transcriptServer';
import { AddressInfo } from 'net';
import { setBaseURL } from './client/remoteService';
import * as db from './server/transcriptManager';

describe('TranscriptManager Integration Tests', () => {
  let server: http.Server;

  // Start server before tests
  beforeAll(async () => {
    const app = Express();
    server = http.createServer(app);
    transcriptServer(app);

    db.initialize();

    await server.listen();
    const address = server.address() as AddressInfo;
    setBaseURL(`http://localhost:${address.port}`);
  });

  // Stop server after tests
  afterAll(async () => {
    await server.close();
  });

  // Reset datastore before each test
  beforeEach(() => {
    db.initialize();
  });

  // 1. POST /transcripts valid
  it('should create a student and return a valid ID', async () => {
    const created = await client.addStudent('Aziza');
    expect(created.studentID).toBeGreaterThan(0);

    const ids = await client.getStudentIDs('Aziza');
    expect(ids).toContain(created.studentID);
  });

  // 2. POST /transcripts invalid (400)
  it('should reject empty or missing names', async () => {
    await expect(client.addStudent('')).rejects.toThrow();
  });

  // 3. GET /transcripts/:id
  it('should fetch transcript for valid ID and fail for missing', async () => {
    const created = await client.addStudent('Jasur');
    const transcript = await client.getTranscript(created.studentID);
    expect(transcript.student.studentName).toBe('Jasur');

    await expect(client.getTranscript(9999)).rejects.toThrow();
  });

  // 4. GET /studentids?name=...
  it('should return all IDs for students with the same name', async () => {
    const s1 = await client.addStudent('Nigora');
    const s2 = await client.addStudent('Nigora');

    const ids = await client.getStudentIDs('Nigora');
    expect(ids).toEqual(expect.arrayContaining([s1.studentID, s2.studentID]));
  });

  // 5. DELETE /transcripts/:id
  it('should delete a student and prevent further access', async () => {
    const created = await client.addStudent('Ali');
    await client.deleteStudent(created.studentID);

    const ids = await client.getStudentIDs('Ali');
    expect(ids).not.toContain(created.studentID);

    await expect(client.getTranscript(created.studentID)).rejects.toThrow();
  });

  // 6. POST /transcripts/:studentID/:course
  it('should add grade and reject duplicate or invalid grades', async () => {
    const created = await client.addStudent('Vali');

    // happy path
    await client.addGrade(created.studentID, 'CS360', 90);
    const grade = await client.getGrade(created.studentID, 'CS360');
    expect(grade.grade).toBe(90);

    // duplicate course
    await expect(client.addGrade(created.studentID, 'CS360', 95)).rejects.toThrow();

    // invalid grade
    await expect(client.addGrade(created.studentID, 'CS411', '' as any)).rejects.toThrow();
  });

  // 7. GET /transcripts/:studentID/:course
  it('should return correct grade object', async () => {
    const created = await client.addStudent('Dilshod');
    await client.addGrade(created.studentID, 'CS411', 85);

    const grade = await client.getGrade(created.studentID, 'CS411');
    expect(grade).toMatchObject({
      studentID: created.studentID,
      course: 'CS411',
      grade: 85,
    });
  });
});
