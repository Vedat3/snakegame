import SnakeGame from "@/components/SnakeGame";

export default function Home() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0a0118',
      margin: 0,
      padding: '20px'
    }}>
      <SnakeGame />
    </div>
  );
}

