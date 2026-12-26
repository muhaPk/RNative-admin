import PageMeta from "../../components/common/PageMeta";

export default function Chat() {
  return (
    <>
      <PageMeta
        title="Chat | Admin Dashboard"
        description="Communicate with clients"
      />
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800 dark:text-white">
            Chat
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Communicate with clients
          </p>
        </div>

        <div className="min-h-[400px] rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]" />
      </div>
    </>
  );
}
