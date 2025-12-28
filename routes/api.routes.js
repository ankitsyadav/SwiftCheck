const router = require('express').Router();
const monitor = require('../services/monitor.service');

router.get('/urls', (req, res) => {
  res.json(monitor.getAllUrls());
});

router.post('/urls', (req, res) => {
  try {
    const { url } = req.body;
    const added = monitor.addUrl(url);
    res.status(201).json(added);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.delete('/urls/:id', (req, res) => {
  const { id } = req.params;
  monitor.deleteUrl(id);
  res.status(204).end();
});

router.post('/checks/run', async (req, res) => {
  try {
    const result = await monitor.performCheckForAll();
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/checks', (req, res) => {
  const checks = require('../services/storage').readChecks();
  res.json(checks);
});

module.exports = router;
