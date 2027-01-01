import axios from 'axios';

describe('GET /health', () => {
  it('should report healthy', async () => {
    const res = await axios.get('/health');

    expect(res.status).toBe(200);
    expect(res.data).toEqual({ status: 'ok' });
  });
});
