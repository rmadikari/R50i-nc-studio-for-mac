// Runs the OpenSCQ30 command line tool. No shell is used.
const { execFile } = require('child_process');

// name, OpenSCQ30 model code, 3D style, kind
const MODELS = [
  ['R50i NC', 'A3959', 'stem', 'Earbuds'], ['R50i', 'A3949', 'compact', 'Earbuds'],
  ['P20i', 'A3949', 'compact', 'Earbuds'], ['P30i', 'A3959', 'stem', 'Earbuds'],
  ['P40i', 'A3955', 'stem', 'Earbuds'], ['A20i', 'A3948', 'compact', 'Earbuds'],
  ['Liberty 4', 'A3953', 'stem', 'Earbuds'], ['Liberty 4 NC', 'A3947', 'stem', 'Earbuds'],
  ['Liberty 5', 'A3957', 'stem', 'Earbuds'], ['Space A40', 'A3936', 'compact', 'Earbuds'],
  ['Q20i', 'A3004', 'over', 'Headphones'], ['Life Q30', 'A3028', 'over', 'Headphones'],
  ['Space Q45', 'A3040', 'over', 'Headphones'], ['Space One', 'A3035', 'over', 'Headphones'],
  ['Space One Pro', 'A3062', 'over', 'Headphones'],
];
const MAC = /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/;

function create(cli) {
  let queue = Promise.resolve();
  const exec = (file, args) => new Promise((resolve, reject) =>
    execFile(file, args, { timeout: 30000, windowsHide: true, maxBuffer: 4e6 },
      (err, out, errOut) => err ? reject(new Error((errOut || err.message).trim())) : resolve(out)));
  // One Bluetooth command at a time.
  const run = (...args) => (queue = queue.catch(() => {}).then(() => exec(cli, args)));

  let current = null; // { mac, demo, ids }

  async function read(extra = []) {
    const gets = current.ids.flatMap(id => ['-g', id]);
    const out = JSON.parse(await run('device', '-a', current.mac, 'setting', '--json', ...extra, ...gets));
    return Object.fromEntries(out.map(x => [x.settingId, x.value.value]));
  }

  return {
    models: () => MODELS,

    async connect(index, address) {
      const model = MODELS[index];
      if (!model) throw new Error('Unknown model');
      const demo = !address;
      const mac = demo ? `00:00:00:00:00:${(index + 1).toString(16).padStart(2, '0')}`.toUpperCase() : String(address).toUpperCase();
      if (!MAC.test(mac)) throw new Error('Invalid Bluetooth address');
      current = null;
      await run('paired-devices', 'remove', '-a', mac).catch(() => {});
      await run('paired-devices', 'add', '-a', mac, '-m', 'Soundcore' + model[1], ...(demo ? ['--demo'] : []));
      const settings = JSON.parse(await run('device', '-a', mac, 'list-settings', '--json', '--no-categories'));
      const ids = Object.keys(settings).filter(id => !['action', 'importString'].includes(settings[id].type));
      current = { mac, demo, ids, settings };
      return { demo, settings, values: await read() };
    },

    async set(id, value) {
      const setting = current && current.settings[id];
      if (!setting) throw new Error('Setting not available');
      const text = Array.isArray(value) ? value.map(n => Math.round(Number(n))).join(',') : String(value);
      const values = await read(['--set', `${id}=${text}`]);
      // Demo devices reset between commands, so only report the change itself.
      return current.demo ? { [id]: values[id] } : values;
    },

    async bluetooth() {
      if (process.platform === 'darwin') {
        const data = JSON.parse(await exec('system_profiler', ['SPBluetoothDataType', '-json'])).SPBluetoothDataType[0];
        return [...(data.device_connected || []), ...(data.device_not_connected || [])]
          .flatMap(entry => Object.entries(entry))
          .filter(([, info]) => info.device_address)
          .map(([name, info]) => ({ name, address: info.device_address.replace(/-/g, ':') }));
      }
      if (process.platform === 'win32') {
        const script = "@(Get-PnpDevice -Class Bluetooth | Where-Object InstanceId -like 'BTHENUM\\DEV_*' | Select-Object FriendlyName,InstanceId) | ConvertTo-Json -Compress";
        const out = await exec('powershell.exe', ['-NoProfile', '-Command', script]);
        return [].concat(JSON.parse(out || '[]')).flatMap(d => {
          const hex = /DEV_([0-9A-F]{12})/i.exec(d.InstanceId);
          return hex ? [{ name: d.FriendlyName, address: hex[1].match(/../g).join(':') }] : [];
        });
      }
      return [];
    },
  };
}
module.exports = { create };
