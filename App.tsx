import { Directory, File, Paths } from 'expo-file-system';
import { useState } from 'react';
import { Button, ScrollView, StyleSheet, Text } from 'react-native';

// Minimal repro for expo/expo#54469: constructing File/Directory objects and
// reading `.name` / `.extension` goes through PathUtilities.join / basename /
// extname, which parse every URI with the JS URL polyfill in Hermes.
//
// The benchmark only builds objects and reads getters. It never touches the
// disk, so the time is pure JS path handling.

const ITERATIONS = 1000;

const measure = (label: string, work: (index: number) => unknown) => {
  for (let index = 0; index < 50; index++) work(index); // warm-up
  const startedAt = performance.now();
  for (let index = 0; index < ITERATIONS; index++) work(index);
  const totalMs = performance.now() - startedAt;
  return `${label}: ${totalMs.toFixed(1)} ms total, ${((totalMs / ITERATIONS) * 1000).toFixed(0)} µs per iteration`;
};

const runBenchmark = () => {
  const documentUri = Paths.document.uri;
  return [
    `__DEV__=${String(__DEV__)} (use a production bundle: npx expo start --no-dev --minify)`,
    `Paths.document.uri = ${documentUri}`,
    `${ITERATIONS} iterations each:`,
    measure('new Directory(Paths.document, "users", "u1", "sessions", id)', (index) =>
      new Directory(Paths.document, 'users', 'u1', 'sessions', `session-${index}`)
    ),
    measure('new File(directory, "index.json") incl. its Directory', (index) => {
      const directory = new Directory(Paths.document, 'users', 'u1', 'sessions', `session-${index}`);
      return new File(directory, 'index.json');
    }),
    measure('new File(Paths.document, name) + .name + .extension', (index) => {
      const file = new File(Paths.document, `session-${index}.json`);
      return file.name + file.extension;
    }),
    measure('control: the same URIs built by string concatenation', (index) => {
      const directoryUri = `${documentUri.replace(/\/$/, '')}/users/u1/sessions/session-${index}`;
      return `${directoryUri}/index.json`;
    }),
  ];
};

export default function App() {
  const [lines, setLines] = useState<string[]>([]);
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>expo-file-system path cost</Text>
      <Button
        title="Run benchmark"
        testID="run-benchmark"
        onPress={() => {
          const result = runBenchmark();
          console.log(result.join('\n'));
          setLines(result);
        }}
      />
      {lines.map((line) => (
        <Text key={line} style={styles.line} selectable>
          {line}
        </Text>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 80, gap: 12 },
  title: { fontSize: 20, fontWeight: '600' },
  line: { fontFamily: 'Menlo', fontSize: 13 },
});
