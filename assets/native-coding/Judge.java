import java.util.Scanner;

public final class Judge {
    public static void main(String[] args) {
        try (Scanner input = new Scanner(System.in)) {
            int length = input.nextInt();
            long target = input.nextLong();
            if (length < 0 || length > 10000) {
                throw new IllegalArgumentException("Invalid reading count");
            }
            long[] readings = new long[length];
            for (int index = 0; index < length; index++) {
                readings[index] = input.nextLong();
            }
            System.out.println(Learner.solve(readings, target));
        }
    }
}
