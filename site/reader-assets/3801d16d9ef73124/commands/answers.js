// Browser FFT settings and normalization match the TensorFlow Speech Commands 18w training input.
const VoiceAnswers = (() => {
  let loading, model, words, context;
  function prepare() {
    if (!loading) {
      loading = (async () => {
        if (!window.tf) {
          await new Promise((resolve, reject) => {
            const tag = document.createElement('script');
            tag.src = readerRuntime+'../ba11eda93c350c97/commands/tf.min.js';
            tag.onload = resolve;
            tag.onerror = () => { tag.remove(); reject(new Error('Voice software did not load.')); };
            document.head.append(tag);
          });
        }
        await tf.ready();
        const [net, labels] = await Promise.all([
          tf.loadLayersModel(readerRuntime+'../ba11eda93c350c97/commands/model.json'),
          fetch(readerRuntime+'commands/metadata.json').then(r => { if (!r.ok) throw Error(); return r.json(); })
        ]);
        model = net;
        words = labels.words;
      })().catch(error => { loading = null; throw error; });
    }
    return loading;
  }
  function resumeAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || !navigator.mediaDevices?.getUserMedia) throw new Error('Microphone input is unavailable in this browser.');
    if (!context || context.state === 'closed') context = new Audio({sampleRate:44100});
    return context.resume();
  }
  function predict(frames) {
    return tf.tidy(() => {
      const x = tf.tensor4d(frames, model.inputs[0].shape.map(n => n || 1));
      const {mean, variance} = tf.moments(x);
      const scores = model.predict(x.sub(mean).div(variance.sqrt().add(1e-7))).dataSync();
      let best = 0;
      for (let i=1; i<scores.length; i++) if (scores[i] > scores[best]) best=i;
      const word = words[best];
      return (word === 'yes' || word === 'no') && scores[best] >= 0.75 ? word : '';
    });
  }
  const input = () => navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
  function release(stream) { stream?.getTracks().forEach(track=>track.stop()); }
  async function enable() {
    const resumed = resumeAudio();
    const permission = input().then(release);
    await Promise.all([resumed, permission, prepare()]);
  }
  async function listen(signal, ready, onset) {
    await prepare();
    if (signal.aborted) return '';
    if (!context || context.state !== 'running') throw new Error('Click Listen for my answer to activate the microphone.');
    const stream = await input();
    let ticker, deadline, source;
    try {
      if (signal.aborted) return '';
      source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0;
      source.connect(analyser);
      const [, frameCount, bins] = model.inputs[0].shape;
      const frame = new Float32Array(bins);
      // The model examines a one-second rolling window, including the onset of the answer.
      const windowData = new Float32Array(frameCount * bins).fill(-100);
      let count = 0;
      return await new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => resolve(''), {once:true});
        stream.getAudioTracks()[0].addEventListener('ended', () => resolve(''), {once:true});
        ready();
        deadline = setTimeout(()=>resolve(''),10000);
        ticker = setInterval(()=>{
          try {
            analyser.getFloatFrequencyData(frame);
            for(let i=0;i<bins;i++) if(!Number.isFinite(frame[i])) frame[i]=-100;
            if (Math.max(...frame)>-55) onset?.();
            windowData.copyWithin(0,bins);
            windowData.set(frame,(frameCount-1)*bins);
            if (++count % 6 === 0 && Math.max(...windowData) > -68) {
              const word = predict(windowData);
              if (word) resolve(word);
            }
          } catch(error) { reject(error); }
        },1024/44100*1000);
      });
    } finally { clearInterval(ticker);clearTimeout(deadline);source?.disconnect();release(stream); }
  }
  return {enable,listen,resumeAudio};
})();
