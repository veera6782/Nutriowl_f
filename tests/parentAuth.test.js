import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverPath = fileURLToPath(new URL('../server/server.js', import.meta.url));

async function availablePort() {
  const socket = createServer();
  await new Promise((resolve, reject) => {
    socket.once('error', reject);
    socket.listen(0, '127.0.0.1', resolve);
  });
  const { port } = socket.address();
  await new Promise((resolve, reject) => socket.close(error => error ? reject(error) : resolve()));
  return port;
}

describe('parent account authentication', () => {
  let baseUrl;
  let databaseDirectory;
  let serverProcess;

  beforeAll(async () => {
    const port = await availablePort();
    databaseDirectory = await mkdtemp(path.join(os.tmpdir(), 'nutriowl-parent-auth-'));
    serverProcess = spawn(process.execPath, [serverPath], {
      env: {
        ...process.env,
        API_PORT: String(port),
        NUTRIOWL_DATABASE_PATH: path.join(databaseDirectory, 'database.json')
      },
      stdio: 'ignore'
    });
    baseUrl = `http://127.0.0.1:${port}`;

    const startupDeadline = Date.now() + 10000;
    while (Date.now() < startupDeadline) {
      if (serverProcess.exitCode !== null) throw new Error('Backend exited before it became ready.');
      try {
        const response = await fetch(`${baseUrl}/api/profile`);
        if (response.status === 401) return;
      } catch {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
    throw new Error('Backend did not become ready in time.');
  }, 15000);

  afterAll(async () => {
    if (serverProcess && serverProcess.exitCode === null) {
      serverProcess.kill();
      await new Promise(resolve => serverProcess.once('exit', resolve));
    }
    if (databaseDirectory) await rm(databaseDirectory, { recursive: true, force: true });
  });

  it('creates and links a parent account that can access the child profile and goals', async () => {
    const unauthenticatedLink = await fetch(`${baseUrl}/api/auth/link-parent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'parent@example.com', password: 'parent-password', createAccount: true })
    });
    expect(unauthenticatedLink.status).toBe(401);

    const childSignupResponse = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'child@example.com', password: 'child-password' })
    });
    expect(childSignupResponse.status).toBe(201);
    const childSession = await childSignupResponse.json();

    const parentLinkResponse = await fetch(`${baseUrl}/api/auth/link-parent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${childSession.token}`
      },
      body: JSON.stringify({
        email: 'PARENT@example.com',
        password: 'parent-password',
        createAccount: true
      })
    });
    expect(parentLinkResponse.status).toBe(200);
    expect(await parentLinkResponse.json()).toMatchObject({ success: true });

    const invalidLinkResponse = await fetch(`${baseUrl}/api/auth/link-parent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${childSession.token}`
      },
      body: JSON.stringify({ email: 'parent@example.com', password: 'parent-password' })
    });
    expect(invalidLinkResponse.status).toBe(400);

    const parentSigninResponse = await fetch(`${baseUrl}/api/auth/signin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'parent@example.com', password: 'parent-password' })
    });
    expect(parentSigninResponse.status).toBe(200);
    const parentSession = await parentSigninResponse.json();
    expect(parentSession.profile.email).toBe('child@example.com');

    const profileResponse = await fetch(`${baseUrl}/api/profile`, {
      headers: { Authorization: `Bearer ${parentSession.token}` }
    });
    expect(profileResponse.status).toBe(200);
    expect((await profileResponse.json()).email).toBe('child@example.com');

    const updateProfileResponse = await fetch(`${baseUrl}/api/profile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${parentSession.token}`
      },
      body: JSON.stringify({
        name: 'Child Name',
        email: 'child@example.com',
        age: 12,
        ageMonths: 4,
        growthReferenceSex: 'female',
        height: 145,
        weight: 38,
        activityLevel: 'moderate',
        goals: ['balanced'],
        onboardingCompleted: true
      })
    });
    expect(updateProfileResponse.status).toBe(200);
    expect(await updateProfileResponse.json()).toMatchObject({
      name: 'Child Name',
      email: 'child@example.com',
      ageMonths: 4,
      growthReferenceSex: 'female',
      onboardingCompleted: true
    });

    const goalsResponse = await fetch(`${baseUrl}/api/goals`, {
      headers: { Authorization: `Bearer ${parentSession.token}` }
    });
    expect(goalsResponse.status).toBe(200);
    expect((await goalsResponse.json()).userId).toBe('child@example.com');

    const otherChildSignupResponse = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'other-child@example.com', password: 'child-password' })
    });
    const otherChildSession = await otherChildSignupResponse.json();
    const duplicateLinkResponse = await fetch(`${baseUrl}/api/auth/link-parent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${otherChildSession.token}`
      },
      body: JSON.stringify({
        email: 'parent@example.com',
        password: 'parent-password',
        createAccount: false
      })
    });
    expect(duplicateLinkResponse.status).toBe(409);
  });
});
