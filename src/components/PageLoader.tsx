import React from "react";

interface PageLoaderProps {
  fullScreen?: boolean;
  text?: string;
  className?: string;
}

const PageLoader: React.FC<PageLoaderProps> = ({
  fullScreen = true,
  text = "Yuklanmoqda...",
  className = "",
}) => {
  const content = (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <div className="loader">
        <div className="box box0">
          <div />
        </div>
        <div className="box box1">
          <div />
        </div>
        <div className="box box2">
          <div />
        </div>
        <div className="box box3">
          <div />
        </div>
        <div className="box box4">
          <div />
        </div>
        <div className="box box5">
          <div />
        </div>
        <div className="box box6">
          <div />
        </div>
        <div className="box box7">
          <div />
        </div>
        <div className="ground">
          <div />
        </div>
      </div>
      {text && (
        <span className="mt-4 font-mono font-bold text-xs uppercase tracking-widest text-[#006830] dark:text-[#86efac] animate-pulse">
          {text}
        </span>
      )}
    </div>
  );

  if (!fullScreen) return content;

  return (
    <div
      id="pageLoader"
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-white dark:bg-[#0A1F14] transition-colors duration-300"
    >
      {content}
    </div>
  );
};

export default PageLoader;
